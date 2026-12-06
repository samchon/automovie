import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanLegSeedTimes } from "./humanLegSeedTimes";

test("lists one second per frame from 0, the last clamped to the end", () => {
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  const times: number[] = humanLegSeedTimes(2.5 * step);
  assert.deepEqual(times, [0, step, 2 * step]);
  // A whole number of frames ends on the plan's end itself.
  assert.deepEqual(humanLegSeedTimes(3 * step).at(-1), 3 * step);
  assert.deepEqual(humanLegSeedTimes(0), [0]);
});
