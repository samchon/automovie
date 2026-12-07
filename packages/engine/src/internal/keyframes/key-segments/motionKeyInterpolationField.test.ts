import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { motionKeyInterpolationField } from "./motionKeyInterpolationField";

const paths = {
  value: (k: number): string => `keys[${k}].value`,
  interpolation: (k: number): string => `keys[${k}]`,
};

describe("motionKeyInterpolationField", () => {
  test("names a scalar field and a vector axis's field", () => {
    assert.equal(motionKeyInterpolationField(paths, undefined, 2, "velocity"), "keys[2].velocity");
    assert.equal(motionKeyInterpolationField(paths, "y", 0, "after"), "keys[0].after.y");
  });
});
