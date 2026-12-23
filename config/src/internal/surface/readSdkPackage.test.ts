import assert from "node:assert/strict";
import type { Dirent } from "node:fs";
import { test } from "vitest";

import type { ISdkManifest } from "./ISdkManifest";
import type { ISdkPackage } from "./ISdkPackage";
import { readSdkPackage } from "./readSdkPackage";

const manifest: ISdkManifest = {
  name: "@automovie/unit",
  files: ["lib", "!lib/internal/test"],
  publishConfig: {
    bin: { unit: "./lib/bin.js" },
    exports: {
      ".": { types: "./lib/index.d.ts" },
      "./codec": { types: "./lib/codec/index.d.ts" },
      "./package.json": "./package.json",
    },
  },
};

test("discovers the same published family and executable in source and declarations", () => {
  const text: string = JSON.stringify(manifest);
  const source: ISdkPackage | null = readSdkPackage("unit", false, text);
  const built: ISdkPackage | null = readSdkPackage("unit", true, text);
  assert.ok(source && built);
  assert.deepEqual(source.entries, ["index.ts", "codec/index.ts"]);
  assert.deepEqual(source.bins, ["bin.ts"]);
  assert.deepEqual(built.entries, ["index.d.ts", "codec/index.d.ts"]);
  assert.deepEqual(built.bins, ["bin.d.ts"]);
  assert.deepEqual(built.files, ["lib", "!lib/internal/test"]);
});

test("inspects SDK code separately from published authoring guides", () => {
  const guides: Record<string, string> = {
    "./AGENTS.md": "./AGENTS.md",
    "./.agents/skills/*.md": "./.agents/skills/*.md",
  };
  const files: string[] = [...manifest.files, "AGENTS.md", ".agents/skills/**/*.md"];
  const exports: ISdkManifest["publishConfig"]["exports"] = { ...manifest.publishConfig.exports, ...guides };
  for (const built of [false, true]) {
    function read(
      entries: Record<string, string | { types?: string } | undefined>,
      shipped: string[] = files,
    ): ISdkPackage | null {
      return readSdkPackage("unit", built, JSON.stringify({
        ...manifest, files: shipped, publishConfig: { ...manifest.publishConfig, exports: entries },
      }));
    }
    assert.deepEqual(read(exports)?.entries, read(manifest.publishConfig.exports)?.entries);
    for (const key of Object.keys(guides)) {
      assert.throws(() => read({ ...exports, [key]: "./lib/private.js" }), /must point/);
      assert.throws(() => read({ ...exports, [key]: undefined }), /missing guide/);
    }
    for (const file of ["AGENTS.md", ".agents/skills/**/*.md"])
      assert.throws(() => read(exports, files.filter((item: string): boolean => item !== file)), /does not ship/);
    assert.throws(() => read({ ...exports, "./codec": "./lib/codec.js" }), /needs a declaration/);
  }
});

test("rejects an invalid package entry instead of treating it as generated output", () => {
  assert.throws(() => readSdkPackage("unit", true, "{"), SyntaxError);
  for (const [exports, reason] of [
    [{}, /has no root export/],
    [{ ".": { types: "./src/index.ts" } }, /needs a declaration/],
    [{ ".": { types: "./lib/wrong.d.ts" } }, /index.d.ts/],
  ] as const) {
    const text: string = JSON.stringify({ ...manifest, publishConfig: { exports } });
    assert.throws(() => readSdkPackage("unit", true, text), reason);
  }
  const omitted: string = JSON.stringify({ ...manifest, files: ["src"] });
  assert.throws(() => readSdkPackage("unit", true, omitted), /does not ship lib/);
});

test("skips only former package folders containing exclusively generated directories", () => {
  function directory(name: string): Pick<Dirent, "name" | "isDirectory"> {
    return { name, isDirectory: (): boolean => true };
  }
  const output: Pick<Dirent, "name" | "isDirectory">[] = [directory("lib"), directory("node_modules")];
  const missing: RegExp = /packages\/unit\/package\.json is missing/u;
  for (const built of [false, true]) {
    assert.equal(readSdkPackage("unit", built, output), null);
    for (const entry of output)
      assert.equal(readSdkPackage("unit", built, [entry]), null);
    assert.throws(() => readSdkPackage("unit", built, []), missing);
    for (const name of ["src", "docs", "config", "other"])
      assert.throws(() => readSdkPackage("unit", built, [...output, directory(name)]), missing);
    for (const name of ["lib", "node_modules", "package.json", "README.md"])
      assert.throws(() => readSdkPackage("unit", built, [
        { name, isDirectory: (): boolean => false },
      ]), missing);
  }
});
