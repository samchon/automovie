import type * as Esbuild from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { loadProductionEsbuild } from "./loadProductionEsbuild";

describe("loadProductionEsbuild", (): void => {
  test("resolves esbuild directly from a package that declares it", (): void => {
    const hostRoot: string = path.resolve(__dirname, "..", "..", "..");
    const esbuild: typeof Esbuild = loadProductionEsbuild(hostRoot);
    assert.equal(
      esbuild,
      createRequire(path.join(hostRoot, "package.json"))("esbuild"),
    );
  });

  test("resolves esbuild transitively through vite in a capture production", (): void => {
    const humanRoot: string = path.resolve(
      __dirname,
      "..",
      "..",
      "..",
      "..",
      "human",
    );
    const esbuild: typeof Esbuild = loadProductionEsbuild(humanRoot);
    const fromRoot: NodeJS.Require = createRequire(
      path.join(humanRoot, "package.json"),
    );
    assert.equal(
      esbuild,
      createRequire(fromRoot.resolve("vite/package.json"))("esbuild"),
    );
  });

  test("accepts a relative production root path", (): void => {
    const hostRoot: string = path.resolve(__dirname, "..", "..", "..");
    const relativeCliRoot: string = path.relative(process.cwd(), hostRoot);
    const esbuild: typeof Esbuild = loadProductionEsbuild(relativeCliRoot);
    assert.equal(
      esbuild,
      createRequire(path.join(hostRoot, "package.json"))("esbuild"),
    );
  });

  test("refuses a production root with neither esbuild nor vite", (): void => {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-esbuild-missing-"),
    );
    try {
      fs.writeFileSync(
        path.join(root, "package.json"),
        JSON.stringify({ name: "bare-production", private: true }),
      );
      assert.throws(() => loadProductionEsbuild(root), /esbuild/u);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
