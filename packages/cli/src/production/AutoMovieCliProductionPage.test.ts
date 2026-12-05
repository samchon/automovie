import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { planProductionPageViteConfig } from "../internal/page/planProductionPageViteConfig";
import { AutoMovieCliProductionPage } from "./AutoMovieCliProductionPage";
import type { AutoMovieCliProductionPageTypes } from "./AutoMovieCliProductionPageTypes";

describe("AutoMovieCliProductionPage", () => {
  test("delegates page writing and Vite planning to their internal owners", () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-production-page-"));
    try {
      fs.writeFileSync(path.join(root, "scene.ts"), "export {};\n");
      const page: AutoMovieCliProductionPageTypes.WrittenPage =
        AutoMovieCliProductionPage.writeModulePage({
          root,
          module: "scene.ts",
          kind: "inspect",
          title: "inspect",
          body: "",
          script: (specifier: string): string => `import ${JSON.stringify(specifier)};\n`,
        });
      assert.ok(fs.existsSync(path.join(page.folder, "index.html")));
      assert.deepEqual(
        AutoMovieCliProductionPage.planViteConfig(page),
        planProductionPageViteConfig(page),
      );
      page.remove();
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  });
});
