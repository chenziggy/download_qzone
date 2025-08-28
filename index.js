const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto("https://user.qzone.qq.com/63230170/4");


  const loginFrame = page.frame({ name: "login_frame" });
 if (!loginFrame) {
    console.error("❌ 没找到 iframe");
    return;
  }
  const loginBtn = await loginFrame.$$('a.face');
  if (!loginBtn) {
    console.error("❌ 没找到登录按钮");
    return;
  }
  loginBtn[0].click()


  await page.waitForTimeout(5000); // 等待 15 秒，确保登录完成
  // 切换到 iframe
  const frame = page.frame({ name: "app_canvas_frame" });
  if (!frame) {
    console.error("❌ 没找到 iframe");
    return;
  }

  // 找相册
  const albums = await frame.$$eval("a.album-cover.js-album-cover", els =>
    els.map(el => ({
      title: el.getAttribute("data-title"),
      href: el.getAttribute("href"),
      el
    }))
  );
  console.log(`🗂️ 找到 ${albums.length} 个相册`);

  if (albums.length === 0) return;


  for (let d = 0; d < albums.length; d++) {
    const album = albums[d];

    console.log("🚀 ~ run ~ album:", album)
    // 进入相册
    const albumElements = await frame.$$('a.album-cover.js-album-cover');
if (albumElements[d]) {
    await albumElements[d].click();
} else {
    console.error(`❌ 未找到第 ${d + 1} 个相册元素`);
}
    await frame.waitForTimeout(1000);

  // 找到缩略图
  const thumbs = await frame.$$("a.item-cover.j-pl-photoitem-imgctn");
  console.log(`🖼️ 找到 ${thumbs.length} 张缩略图`);

  // 创建下载目录
    const albumDir = path.join("download", album.title);
    if (!fs.existsSync(albumDir)) fs.mkdirSync(albumDir, { recursive: true });

  let index = 1;

  
      await thumbs[0].click();
      await frame.waitForTimeout(2000);
      let beforeImgUrl = null
  while(true) {
    try {

      // 获取大图地址
      let bigImgUrl = null
      while( true) {
       bigImgUrl = await page.$eval("div#js-img-border img", el => el.src);
      if (bigImgUrl && bigImgUrl !== beforeImgUrl) {
        break;
      }
      await frame.waitForTimeout(500);
      }
      beforeImgUrl = bigImgUrl
       
        const imgName = await page.$eval("#js-photo-name", el => el.textContent.trim());
      console.log(`📷 大图: ${bigImgUrl}`);
      

      // 下载
      const res = await fetch(bigImgUrl);
      const buffer = Buffer.from(await res.arrayBuffer());
      const savePath = path.join(albumDir, imgName+'.jpg');
      fs.writeFileSync(savePath, buffer);
      console.log(`✅ 已保存: ${savePath}`);
      index++;

      // 关闭大图（看页面结构，可能需要点击关闭按钮或者 ESC）
      const closeBtn = await frame.$("a.layer_close, a.mod-close"); // 常见关闭按钮
      if (closeBtn) {
        await closeBtn.click();
        await frame.waitForTimeout(1000);
      }

      await page.click("div#js-img-border", {
  position: {
    x: 420,  // 从元素左边缘偏移100像素
    y: 417    // 从元素上边缘偏移50像素
  }
});

        await frame.waitForTimeout(100);
    } catch (err) {
      console.error("❌ 处理失败", err);
    }
  }
  }

  await browser.close();
}

run();
