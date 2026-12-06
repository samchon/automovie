import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyStepAt } from "./prepareSoftBodyStepAt";

function clock(fixedStepDuration: number): (t: number) => number {
  return prepareSoftBodyStepAt({
    solver: {
      fixedStepDuration,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
  });
}

test("reads the last fixed step a shot second has reached", () => {
  const stepAt: (t: number) => number = clock(0.25);
  assert.deepEqual([0, 0.24, 0.25, 0.5, 0.74, 1].map(stepAt), [0, 0, 1, 2, 2, 4]);
});

test("reads every pre-roll second as the first step", () => {
  const stepAt: (t: number) => number = clock(0.25);
  assert.deepEqual([-0, -0.5, -1e6].map(stepAt), [0, 0, 0]);
});

test("absorbs the rounding of a decimal step at its boundary", () => {
  // 0.3 / 0.1 is 2.9999999999999996 in binary64.
  assert.equal(clock(0.1)(0.3), 3);
  assert.equal(clock(0.1)(0.7), 7);
});
