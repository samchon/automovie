import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendLowerRetreat } from "./bendLowerRetreat";

const body = { measure: { thigh: 0.43, shank: 0.43 } } as IAutoMovieMotionHumanBody;
const rad: number = Math.PI / 180;

test("moves the hips not at all with straight knees, nor while the shank and the thigh tilt alike", () => {
  assert.equal(bendLowerRetreat(body, 0, 0), 0);
  // Equal segments tilted equally cancel: the hip stays over the ankle.
  assert.ok(Math.abs(bendLowerRetreat(body, 40, 0)) < 1e-15);
});

test("carries the hips back by the thigh's tilt past the shank's once the ankle caps the shank", () => {
  const expected: number = 0.43 * Math.sin(62 * rad) - 0.43 * Math.sin(28 * rad);
  assert.ok(Math.abs(bendLowerRetreat(body, 90, 0) - expected) < 1e-15);
});
