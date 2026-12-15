import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { loadProductionEsbuild } from "./loadProductionEsbuild";

describe("loadProductionEsbuild", (): void => {
  test("resolves esbuild directly from a package that declares it", (): void => {
    const cliRoot: string = path.resolve(__dirname, "..", "..", "..");
    const esbuild: typeof import("esbuild") = loadProductionEsbuild(cliRoot);
    assert.equal(typeof esbuild.build, "function");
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
    const esbuild: typeof import("esbuild") = loadProductionEsbuild(humanRoot);
    assert.equal(typeof esbuild.build, "function");
  });

  test("accepts a relative production root path", (): void => {
    const cliRoot: string = path.resolve(__dirname, "..", "..", "..");
    const relativeCliRoot: string = path.relative(process.cwd(), cliRoot);
    const esbuild: typeof import("esbuild") =
      loadProductionEsbuild(relativeCliRoot);
    assert.equal(typeof esbuild.build, "function");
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
