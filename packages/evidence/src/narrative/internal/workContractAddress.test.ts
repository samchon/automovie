import assert from "node:assert/strict";
import { test } from "node:test";

import { workContractAddress } from "./workContractAddress";

test("canonicalizes a Windows separator before classifying an exact address", (): void => {
  assert.deepEqual(workContractAddress("work\\principles\\dialogue\\rule.md"), {
    path: "work/principles/dialogue/rule.md",
    family: "principles",
  });
});

test("classifies only the recognized families below the work root", (): void => {
  for (const family of [
    "principles", "naturalness", "obligations", "discovery", "targets",
  ] as const) {
    const path: string = "work/" + family + "/one.md";
    assert.deepEqual(workContractAddress(path), { path, family });
  }
  for (const path of ["shared/principles/one.md", "work/other/one.md", "work/principles"]) {
    assert.deepEqual(workContractAddress(path), { path, family: undefined });
  }
});

test("does not classify paths with invalid segments, globbing, fragments or filenames", (): void => {
  for (const suffix of [
    "/rule.md",
    "./rule.md",
    "a/../rule.md",
    "a/*.md",
    "a/t?.md",
    "a/[1].md",
    "a/rule.md#scope",
    "a/SkiLL.md",
    "readme.txt",
  ]) {
    const path: string = "work/principles/" + suffix;
    assert.deepEqual(workContractAddress(path), { path, family: undefined });
  }
});
