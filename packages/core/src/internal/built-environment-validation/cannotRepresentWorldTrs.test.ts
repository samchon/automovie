
import assert from "node:assert/strict";
import { test } from "vitest";
import { cannotRepresentWorldTrs } from "./cannotRepresentWorldTrs";

void test("accepts a translation, rotation and non-uniform scale", (): void => {
  // A quarter turn about z with scale (2, 3, 4) and translation (1, 2, 3), column-major.
  assert.equal(cannotRepresentWorldTrs([0, 2, 0, 0, -3, 0, 0, 0, 0, 0, 4, 0, 1, 2, 3, 1]), false);
});

void test("refuses a shear of a billionth", (): void => {
  assert.equal(cannotRepresentWorldTrs([1, 0, 0, 0, 1e-9, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), true);
});

void test("refuses shear and overflowing entries", (): void => {
  assert.equal(cannotRepresentWorldTrs([1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), true);
  assert.equal(cannotRepresentWorldTrs([Infinity, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), true);
});
