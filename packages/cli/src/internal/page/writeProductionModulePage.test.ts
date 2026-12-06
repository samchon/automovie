import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliProductionPageTypes } from "../../production/AutoMovieCliProductionPageTypes";
import { writeProductionModulePage } from "./writeProductionModulePage";

describe("writeProductionModulePage", () => {
  function withRoot(run: (root: string) => void): void {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-module-page-"),
    );
    try {
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "index.ts"), "export {};\n");
      run(root);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  function write(root: string): AutoMovieCliProductionPageTypes.WrittenPage {
    return writeProductionModulePage({
      root,
      module: path.join("src", "index.ts"),
      kind: "draw",
      title: "draw",
      body: "<main></main>",
      script: (specifier: string): string => `import ${JSON.stringify(specifier)};\n`,
    });
  }

  test("writes the page and its script, importing the module relative to the page folder", () => {
    withRoot((root: string): void => {
      const page: AutoMovieCliProductionPageTypes.WrittenPage = write(root);
      assert.equal(
        path.dirname(page.folder),
        path.join(root, "node_modules", ".cache", "automovie"),
      );
      assert.match(path.basename(page.folder), /^draw-\d+-\d+$/u);
      assert.equal(
        fs.readFileSync(path.join(page.folder, "index.html"), "utf8"),
        '<!doctype html>\n<html><head><meta charset="utf-8" /><title>draw</title></head><body><main></main><script type="module" src="./main.js"></script></body></html>\n',
      );
      assert.equal(
        fs.readFileSync(path.join(page.folder, "main.js"), "utf8"),
        'import "../../../../src/index.ts";\n',
      );
      assert.equal(page.configFile, false);
      assert.equal(page.publicDir, false);
      page.remove();
      assert.equal(fs.existsSync(page.folder), false);
    });
  });

  test("finds the production's Vite configuration and public folder", () => {
    withRoot((root: string): void => {
      fs.writeFileSync(path.join(root, "vite.config.mts"), "export default {};\n");
      fs.writeFileSync(path.join(root, "vite.config.ts"), "export default {};\n");
      fs.mkdirSync(path.join(root, "public"));
      const page: AutoMovieCliProductionPageTypes.WrittenPage = write(root);
      assert.equal(page.configFile, path.join(root, "vite.config.ts"));
      assert.equal(page.publicDir, path.join(root, "public"));
      page.remove();
    });
  });

  test("refuses a missing subject module before writing anything", () => {
    withRoot((root: string): void => {
      assert.throws(
        () =>
          writeProductionModulePage({
            root,
            module: "src/missing.ts",
            kind: "draw",
            title: "draw",
            body: "",
            script: (): string => "",
          }),
        { message: `The subject module ${path.join(root, "src", "missing.ts")} does not exist` },
      );
      assert.equal(fs.existsSync(path.join(root, "node_modules")), false);
    });
  });
});
