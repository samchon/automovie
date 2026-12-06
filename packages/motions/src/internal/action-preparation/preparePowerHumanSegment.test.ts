import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { preparePowerHumanSegment } from "./preparePowerHumanSegment";

/** A cubic scalar segment from 1 s to 3 s whose value is u^2 - u, u = t - 1. */
const SCALAR: IAutoMovieMotionHumanPreparedCurve = {
  times: [1, 3],
  width: 1,
  degree: 3,
  coefficients: [0, -1, 1, 0],
};

test("moves the origin to the window's start and scales by its length", () => {
  // From 1.5 s, (v + 0.5)^2 - (v + 0.5) = v^2 - 0.25.
  assert.deepEqual(preparePowerHumanSegment(SCALAR, 0, 0)(1.5, 2.5), [-0.25, 0, 1, 0]);
  // Over 2 s the quadratic power doubles twice.
  assert.deepEqual(preparePowerHumanSegment(SCALAR, 0, 0)(1.5, 3.5), [-0.25, 0, 4, 0]);
  // From the segment's own start over 1 s the powers are unchanged.
  assert.deepEqual(preparePowerHumanSegment(SCALAR, 0, 0)(1, 2), [0, -1, 1, 0]);
});

test("reads the asked value of the asked segment, three values for a rotation", () => {
  const linear = (segment: number, value: number): readonly number[] =>
    [100 * segment + value, 1];
  const vector: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1, 2],
    width: 3,
    degree: 1,
    coefficients: [0, 1, 2].flatMap((value: number) => linear(0, value)).concat(
      [0, 1, 2].flatMap((value: number) => linear(1, value)),
    ),
  };
  assert.deepEqual(preparePowerHumanSegment(vector, 1, 2)(1, 2), [102, 1]);
  const rotation: IAutoMovieMotionHumanPreparedCurve = { ...vector, width: 4 };
  assert.deepEqual(preparePowerHumanSegment(rotation, 1, 1)(1.5, 2), [101.5, 0.5]);
});
