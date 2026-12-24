import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IProductionPackage } from "./IProductionPackage";
import { listProductionPackages } from "./listProductionPackages";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

describe("listProductionPackages", () => {
  function withFiles(
    files: Readonly<Record<string, string>>,
    run: (root: string) => Promise<void>,
  ): Promise<void> {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-packages-")),
    );
    for (const [name, text] of Object.entries(files)) {
      const file: string = path.join(root, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    }
    return run(root).finally(() => fs.rmSync(root, { recursive: true }));
  }

  /** A production whose body comes from a package of another author. */
  const FILES: Readonly<Record<string, string>> = {
    "package.json": JSON.stringify({
      name: "film",
      dependencies: { "dragon-body": "1" },
      devDependencies: { "@automovie/host": "1", "editor-tool": "1" },
    }),
    "node_modules/dragon-body/package.json": JSON.stringify({
      name: "dragon-body",
      version: "1.0.0",
      main: "index.js",
      dependencies: { scales: "1" },
    }),
    "node_modules/dragon-body/index.js": "exports.wings = 2;\n",
    "node_modules/scales/package.json": JSON.stringify({
      name: "scales",
      version: "1.0.0",
    }),
    "node_modules/editor-tool/package.json": JSON.stringify({
      name: "editor-tool",
      version: "1.0.0",
    }),
    "node_modules/@automovie/host/package.json": JSON.stringify({
      name: "@automovie/host",
      version: "1.0.0",
    }),
  };

  test("follows the runtime dependencies of every author and the SDK's own development packages", async () => {
    await withFiles(FILES, async (root: string): Promise<void> => {
      assert.deepEqual(
        listProductionPackages(root, "production").map(
          (pack: IProductionPackage): string | undefined => pack.manifest.name,
        ),
        ["dragon-body", "scales", "@automovie/host"],
      );
    });
  });

  test("gives another identity after one byte of a third-party package changes", async () => {
    await withFiles(FILES, async (root: string): Promise<void> => {
      const before: string = await readProductionSdkIdentity(root, "production");
      assert.equal(await readProductionSdkIdentity(root, "production"), before);
      fs.writeFileSync(
        path.join(root, "node_modules/dragon-body/index.js"),
        "exports.wings = 4;\n",
      );
      const after: string = await readProductionSdkIdentity(root, "production");
      assert.notEqual(after, before);
      // The program never loads the author's editor tool.
      fs.writeFileSync(
        path.join(root, "node_modules/editor-tool/index.js"),
        "exports.color = 1;\n",
      );
      assert.equal(await readProductionSdkIdentity(root, "production"), after);
    });
  });
});
