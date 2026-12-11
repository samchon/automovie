
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMotionCrab } from "../../../legged/AutoMovieMotionCrab";
import { alternatingTetrapod } from "./alternatingTetrapod";

/** Four pairs, front first, on a one-hertz clock from 3 to 5 s. */
const CLOCK: AutoMovieMotionCrab.IAlternatingTetrapod = {
  pairs: [
    { left: "L1", right: "R1" },
    { left: "L2", right: "R2" },
    { left: "L3", right: "R3" },
    { left: "L4", right: "R4" },
  ],
  start: 3,
  end: 5,
  frequency: 1,
  duty: 0.5,
};

describe("alternatingTetrapod", () => {
  test("alternates the two diagonal sets of four every half stride", () => {
    const result: AutoMovieMotionCrab.IResult = alternatingTetrapod(CLOCK);
    assert.ok(result.success && result.value !== null);
    const plan = result.value;
    const set = (phase: number): string[] =>
      plan
        .footfalls(3)
        .filter(({ touchdown }) => touchdown === phase)
        .map(({ effector }) => effector);
    // The hind left's set bears from phase zero, the other from the half.
    assert.deepEqual(set(0), ["R1", "L2", "R3", "L4"]);
    assert.deepEqual(set(0.5), ["L1", "R2", "L3", "R4"]);
    assert.ok(plan.footfalls(3).every(({ duty }) => duty === 0.5));
    assert.deepEqual([plan.when(0.5), plan.when(1.5)], [3.5, 4.5]);
  });
});
