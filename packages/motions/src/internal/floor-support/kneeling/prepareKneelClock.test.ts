import type { IAutoMovieMotionClock } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionClock } from "../../phase-clock/motionClock";
import { prepareKneelClock } from "./prepareKneelClock";

test("reads the kneel phase across the one-nanosecond transition allowance", () => {
  const clock: IAutoMovieMotionClock = motionClock(3, [
    { name: "step", time: 0 },
    { name: "lower", time: 1 },
    { name: "settle", time: 2 },
  ]);
  const step = { name: "step" };
  const lower = { name: "lower" };
  const settle = { name: "settle" };
  const read = prepareKneelClock(clock, [step, lower, settle]);

  assert.deepEqual(read(-0.25), { phase: step, index: 0, u: 0, linear: 0 });
  // The minimum-jerk polynomial at one quarter of the phase is 0.103515625.
  assert.deepEqual(read(0.25), {
    phase: step,
    index: 0,
    u: 0.103515625,
    linear: 0.25,
  });
  assert.equal(read(1 - 2e-9).phase, step);
  assert.deepEqual(read(1 - 0.5e-9), { phase: lower, index: 1, u: 0, linear: 0 });
  assert.deepEqual(read(1.5), { phase: lower, index: 1, u: 0.5, linear: 0.5 });
  assert.deepEqual(read(3.25), { phase: settle, index: 2, u: 1, linear: 1 });
});
