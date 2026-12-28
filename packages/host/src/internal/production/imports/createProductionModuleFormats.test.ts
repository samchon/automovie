import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { createProductionModuleFormats } from "./createProductionModuleFormats";

describe("createProductionModuleFormats", (): void => {
  /** Run with a folder that holds the named files. */
  function withFiles(
    files: Readonly<Record<string, string>>,
    run: (root: string) => void,
  ): void {
    const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-format-")));
    try {
      for (const [file, text] of Object.entries(files)) {
        fs.mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
        fs.writeFileSync(path.join(root, file), text);
      }
      run(root);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  test("names a source's format by its extension, else by its package scope's type", () => {
    withFiles({
      "esm/package.json": '{"type":"module"}',
      "cjs/package.json": '{"type":"commonjs"}',
      "none/package.json": '{"name":"film"}',
    }, (root: string): void => {
      const formatOf: (file: string) => string | undefined = createProductionModuleFormats();
      const format = (file: string): string | undefined => {
        fs.writeFileSync(path.join(root, file), "");
        return formatOf(path.join(root, file));
      };
      // The extension decides, whatever the scope says.
      assert.deepEqual(
        ["cjs/a.mjs", "esm/a.cjs", "cjs/a.mts", "esm/a.cts"].map(format),
        ["module", "commonjs", "module-typescript", "commonjs-typescript"],
      );
      assert.deepEqual(
        ["esm/a.ts", "esm/a.js", "cjs/a.ts", "cjs/a.js"].map(format),
        ["module-typescript", "module", "commonjs-typescript", "commonjs"],
      );
      // A scope without a type is Node's syntax detection to settle, and so is any other extension.
      assert.deepEqual(["none/a.ts", "none/a.js", "esm/a.tsx", "esm/a.json"].map(format), [undefined, undefined, undefined, undefined]);
    });
  });

  test("reads the manifest of a scope once, and one below it still decides for its own files", () => {
    const sources: readonly string[] = [
      "a.ts", "src/b.ts", "src/c.js", "src/old/d.ts", "src/old/e.js", "src/deep/f.ts",
    ];
    withFiles({
      "package.json": '{"type":"module"}',
      "src/old/package.json": '{"type":"commonjs"}',
      ...Object.fromEntries(sources.map((file: string): [string, string] => [file, ""])),
    }, (root: string): void => {
      const formatOf: (file: string) => string | undefined = createProductionModuleFormats();
      const read = vi.spyOn(fs, "readFileSync");
      syncBuiltinESMExports();
      try {
        const formats: readonly (string | undefined)[] = sources.map(
          (file: string): string | undefined => formatOf(path.join(root, file)),
        );
        assert.deepEqual(formats, [
          "module-typescript", "module-typescript", "module",
          "commonjs-typescript", "commonjs", "module-typescript",
        ]);
        // Node names a manifest with the prefix of a long Windows path.
        const real: string = fs.realpathSync.native(root);
        assert.deepEqual(
          read.mock.calls.map(([file]): string => path.relative(real, fs.realpathSync.native(String(file)))),
          ["package.json", path.join("src", "old", "package.json")],
        );
      } finally {
        read.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });
});
