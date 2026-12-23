import assert from "node:assert/strict";
import { test } from "vitest";

import { sdkArchiveErrors } from "./sdkArchiveErrors";

test("checks packed members independently of the barrel and the SDK symbol walk", () => {
  const files: string[] = ["src", "lib", "!src/**/private.*", "!lib/**/private.*"];
  const published: string[] = [
    "src/index.ts", "lib/index.js", "lib/index.d.ts",
    "src/internal/shape.ts", "lib/internal/shape.d.ts", "lib/internal/shape.js",
  ];
  const excluded: string[] = ["src/internal/private.ts", "lib/internal/private.d.ts", "lib/internal/private.js"];
  const disk: string[] = [...published, ...excluded];
  assert.deepEqual(sdkArchiveErrors(files, disk, published), []);
  const incomplete: string[] = published.filter((file: string): boolean => !file.startsWith("lib/internal/"));
  assert.deepEqual(sdkArchiveErrors(files, incomplete, incomplete), [
    "Missing packed file lib/internal/shape.d.ts",
    "Missing packed file lib/internal/shape.js",
  ]);
  for (const missing of published)
    assert.deepEqual(sdkArchiveErrors(files, disk, published.filter((file: string): boolean => file !== missing)),
      [`Missing packed file ${missing}`]);
  for (const extra of [...excluded, "lib/unknown.js"])
    assert.deepEqual(sdkArchiveErrors(files, disk, [...published, extra]),
      [`Unexpected packed file ${extra}`]);
  assert.deepEqual(sdkArchiveErrors(files, disk, [...published, "lib/index.js"]),
    ["Duplicate packed file lib/index.js"]);
});
