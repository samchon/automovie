import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalPushRecoverySwingTimes } from "./physicalPushRecoverySwingTimes";

describe("physicalPushRecoverySwingTimes", () => {
  test("is the remaining time alone within one step", () => {
    assert.deepEqual(physicalPushRecoverySwingTimes(0.01, 0.02), [0.01]);
  });

  test("counts down by a tenth of the remaining time to one sample past zero", () => {
    const times = physicalPushRecoverySwingTimes(0.5, 0.01);
    assert.equal(times[0], 0.5);
    for (let i: number = 1; i < times.length; ++i) assert.ok(Math.abs(times[i - 1]! - times[i]! - 0.05) < 1e-12);
    assert.ok(times.at(-1)! < 0);
    assert.ok(times.slice(0, -1).every((t: number): boolean => t >= 0));
  });

  test("repeats a zero remaining time when the step allows no countdown", () => {
    assert.deepEqual(physicalPushRecoverySwingTimes(0, -1), [0, 0]);
  });
});
