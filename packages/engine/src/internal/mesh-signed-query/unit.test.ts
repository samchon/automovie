import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unit } from "./unit";

describe("unit", () => {
  test("divides a vector by its Euclidean length", () => {
    assert.deepEqual(unit([3, 0, 4]), [0.6, 0, 0.8]);
    assert.deepEqual(unit([0, -2, 0]), [0, -1, 0]);
  });

  test("refuses a zero vector and an overflowing length", () => {
    assert.throws(() => unit([0, 0, 0]), /nonzero normals/);
    assert.throws(() => unit([Number.MAX_VALUE, Number.MAX_VALUE, 0]), /without overflow/);
  });
});
