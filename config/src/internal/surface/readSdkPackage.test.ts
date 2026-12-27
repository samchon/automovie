import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISdkManifest } from "./ISdkManifest";
import type { ISdkPackage } from "./ISdkPackage";
import { readSdkPackage } from "./readSdkPackage.ts";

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
  const source: ISdkPackage = readSdkPackage(false, text);
  const built: ISdkPackage = readSdkPackage(true, text);
  assert.deepEqual(source.entries, ["index.ts", "codec/index.ts"]);
  assert.deepEqual(source.bins, ["bin.ts"]);
  assert.deepEqual(built.entries, ["index.d.ts", "codec/index.d.ts"]);
  assert.deepEqual(built.bins, ["bin.d.ts"]);
  assert.deepEqual(built.files, ["lib", "!lib/internal/test"]);
});

test("takes an exported file that is no module as data, which files must cover", () => {
  const data: Record<string, string> = {
    "./style.css": "./assets/style.css",
    "./schema.json": "./schema.json",
    "./guides/*.md": "./guides/*.md",
  };
  const files: string[] = [...manifest.files, "assets", "schema.json", "guides/**/*.md"];
  for (const built of [false, true]) {
    function read(
      exports: Record<string, string>,
      shipped: string[],
    ): ISdkPackage {
      return readSdkPackage(built, JSON.stringify({
        ...manifest,
        files: shipped,
        publishConfig: { ...manifest.publishConfig, exports: { ...manifest.publishConfig.exports, ...exports } },
      }));
    }
    assert.deepEqual(read(data, files).entries, read({}, files).entries);
    assert.deepEqual(read(data, files).data, ["package.json", "assets/style.css", "schema.json", "guides/*.md"]);
    for (
      const [file, key] of
      [["assets", "./style.css"], ["schema.json", "./schema.json"], ["guides/**/*.md", "./guides/*.md"]] as const
    )
      assert.throws(
        () => read(data, files.filter((item: string): boolean => item !== file)),
        (error: Error): boolean => error.message === `@automovie/unit ${key} is not covered by files`,
      );
    assert.throws(() => read({ "./codec": "./lib/codec.js" }, files), /needs a declaration/);
  }
});

test("rejects an invalid package entry instead of treating it as generated output", () => {
  assert.throws(() => readSdkPackage(true, "{"), SyntaxError);
  for (const [exports, reason] of [
    [{}, /has no root export/],
    [{ ".": { types: "./src/index.ts" } }, /needs a declaration/],
    [{ ".": { types: "./lib/wrong.d.ts" } }, /index.d.ts/],
  ] as const) {
    const text: string = JSON.stringify({ ...manifest, publishConfig: { exports } });
    assert.throws(() => readSdkPackage(true, text), reason);
  }
  const omitted: string = JSON.stringify({ ...manifest, files: ["src"] });
  assert.throws(() => readSdkPackage(true, omitted), /does not ship lib/);
});
