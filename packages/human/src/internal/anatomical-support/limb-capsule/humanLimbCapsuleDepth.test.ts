import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbCapsuleDepth } from "./humanLimbCapsuleDepth";

describe("humanLimbCapsuleDepth", () => {
  test("is the distance to the nearest packed skin sample", () => {
    const skin: Float64Array = Float64Array.from([10, 0, 0, 0, 3, 4, -9, -9, -9]);
    assert.equal(humanLimbCapsuleDepth([0, 0, 0], skin), 5);
    assert.equal(humanLimbCapsuleDepth([10, 0, 0], skin), 0);
  });

  test("is infinite against no skin", () => {
    assert.equal(humanLimbCapsuleDepth([0, 0, 0], new Float64Array(0)), Infinity);
  });
});
