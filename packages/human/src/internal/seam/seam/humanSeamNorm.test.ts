import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamNorm } from "./humanSeamNorm";

describe("humanSeamNorm", () => {
  test("is the Euclidean length in any dimension, without overflow", () => {
    assert.equal(humanSeamNorm([3, 4]), 5);
    assert.equal(humanSeamNorm([1, 2, 2]), 3);
    assert.equal(humanSeamNorm([]), 0);
    // Squaring 3e200 overflows; the length stays within an ulp of 5e200.
    assert.ok(Math.abs(humanSeamNorm([3e200, 4e200]) / 5e200 - 1) <= Number.EPSILON);
  });
});
