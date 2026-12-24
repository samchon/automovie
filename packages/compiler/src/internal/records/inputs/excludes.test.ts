import assert from "node:assert/strict";
import { test } from "vitest";

import { excludes } from "./excludes";

const small = { axis: "size", option: "small" };
const large = { axis: "size", option: "large" };
const plain = { axis: "style", option: "plain" };
const ornate = { axis: "style", option: "ornate" };

test.each([
  ["two options of one axis", small, large, true],
  ["one option twice", small, small, false],
  ["options of two axes", small, plain, false],
  ["a row without a condition", undefined, large, false],
  ["an empty list, which always holds", [], large, false],
  ["lists that differ on one axis", [small, plain], [small, ornate], true],
  ["a list and one test of it", [small, plain], plain, false],
  ["a list and another option of one of its axes", [small, plain], large, true],
  ["what is no condition", { figure: "hem", positive: true }, large, false],
] as const)("%s", (_, left, right, expected): void => {
  assert.equal(excludes(left, right), expected);
  assert.equal(excludes(right, left), expected);
});
