import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryDenseStep } from "./IMotionTrajectoryDenseStep";
import { prepareMotionTrajectoryInterval } from "./prepareMotionTrajectoryInterval";

describe("prepareMotionTrajectoryInterval", () => {
  test("holds the left time and selects the following interval at an unequal knot", (): void => {
    const steps: IMotionTrajectoryDenseStep[] = [
      { time: 1, h: 0.5, x: [], terms: [], q: null, turns: [] },
      { time: 1.5, h: 1.5, x: [], terms: [], q: null, turns: [] },
    ];
    const read = prepareMotionTrajectoryInterval(1, 3, steps);

    assert.deepEqual(read(-1), { index: 0, u: 0 });
    assert.deepEqual(read(1.25), { index: 0, u: 0.5 });
    assert.deepEqual(read(1.5), { index: 1, u: 0 });
    assert.deepEqual(read(2.25), { index: 1, u: 0.5 });
    assert.equal(read(3), undefined);
    assert.equal(read(4), undefined);
  });
});
