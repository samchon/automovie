import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSdkShipped } from "./prepareSdkShipped.ts";

test("an exclusion removes its file, its directory's contents and nothing with a longer name", (): void => {
  const shipped: (file: string) => boolean = prepareSdkShipped([
    "src",
    "!src/executable",
    "!src/internal/other/local.*",
    "!src/**/*[sS]ample*",
    "!src/{left,right}/*.ts",
    "!#notes/*.ts",
    "!!src/kept/*.ts",
  ]);
  for (const file of [
    "src/executable",
    "src/executable/run.ts",
    "src/internal/other/local.ts",
    "src/internal/other/local.d.ts",
    "src/sample.ts",
    "src/internal/Sample-set/one.ts",
    "src/left/a.ts",
    "src/right/b.ts",
    // A leading hash is a folder name here, never a comment.
    "#notes/a.ts",
  ])
    assert.equal(shipped(file), false, file);
  for (const file of [
    "src/index.ts",
    "src/executables/run.ts",
    "src/internal/other/localized.ts",
    "src/SAMPLE.ts",
    "src/middle/a.ts",
    "src/left/deep/a.ts",
    // A second exclamation mark is literal and never selects the complement.
    "src/kept/a.ts",
    "other/a.ts",
  ])
    assert.equal(shipped(file), true, file);
  assert.equal(prepareSdkShipped(["src"])("src/executable/run.ts"), true);
});
