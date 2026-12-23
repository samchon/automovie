import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieHostProductionPage } from "./AutoMovieHostProductionPage";

describe("AutoMovieHostProductionPage", () => {
  /** Run in a production that has the host's own Vite installed. */
  async function withProduction(
    run: (root: string) => Promise<void>,
  ): Promise<void> {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-page-")),
    );
    try {
      fs.mkdirSync(path.join(root, "src"));
      fs.writeFileSync(path.join(root, "src", "index.ts"), "export {};\n");
      fs.writeFileSync(path.join(root, "package.json"), '{"type":"module"}\n');
      fs.mkdirSync(path.join(root, "node_modules"));
      fs.symlinkSync(
        path.dirname(
          createRequire(__filename).resolve("vite/package.json"),
        ),
        path.join(root, "node_modules", "vite"),
        "junction",
      );
      await run(root);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  test("writes a page and plans its Vite config with the production's configuration", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const configFile: string = path.join(root, "vite.config.mts");
      fs.writeFileSync(configFile, "export default {};\n");
      const page: AutoMovieHostProductionPage.IWrittenPage =
        await AutoMovieHostProductionPage.writeModulePage({
          root,
          module: "src/index.ts",
          kind: "draw",
          title: "draw",
          body: "",
          script: (specifier: string): string =>
            `import ${JSON.stringify(specifier)};\n`,
        });
      const config: AutoMovieHostProductionPage.IViteConfig =
        AutoMovieHostProductionPage.planViteConfig(page);
      assert.ok(config.configFile !== false);
      assert.equal(path.resolve(config.configFile), configFile);
      assert.equal(config.root, page.folder);
      assert.deepEqual(config.optimizeDeps.entries, [page.entry]);
      page.remove();
      assert.equal(fs.existsSync(path.join(page.folder, page.entry)), false);
    });
  });
});
