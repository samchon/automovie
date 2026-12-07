import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { nearer } from "./nearer";

/** A reach refusal measuring `value`. */
function miss(value: unknown): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "hand",
    value,
    reason: "the hand misses the goal",
    fix: "move the goal",
  });
}

describe("nearer", () => {
  test("orders measured misses by size", () => {
    assert.equal(nearer(miss(0.1), miss(0.2)), true);
    assert.equal(nearer(miss(0.2), miss(0.1)), false);
    assert.equal(nearer(miss(0.1), miss(0.1)), false);
  });

  test("puts a measured miss under an unmeasured one", () => {
    assert.equal(nearer(miss(5), miss("leftHand")), true);
    assert.equal(nearer(miss("leftHand"), miss(5)), false);
    assert.equal(nearer(miss("leftHand"), miss(undefined)), false);
  });
});
