import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryRotationCurve } from "./prepareMotionTrajectoryRotationCurve";

describe("prepareMotionTrajectoryRotationCurve", (): void => {
  test("starts at zero and ends at the first coefficient per axis", (): void => {
    // u (a + w (b + u (c + w d))) is 0 at u = 0 and a at u = 1.
    const read = prepareMotionTrajectoryRotationCurve([
      { x: 1, y: -2, z: 3 },
      { x: 5, y: 6, z: 7 },
      { x: 8, y: 9, z: 10 },
      { x: 11, y: 12, z: 13 },
    ]);
    assert.deepEqual(read(0), { x: 0, y: 0, z: 0 });
    assert.deepEqual(read(1), { x: 1, y: -2, z: 3 });
  });

  test("reads each axis from its own quartic at the midpoint", (): void => {
    // At u = 1/2: (1/2)(a + (1/2)(b + (1/2)(c + (1/2) d))).
    const read = prepareMotionTrajectoryRotationCurve([
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: 0 },
    ]);
    assert.deepEqual(read(0.5), { x: 0.5, y: 0.25, z: 0.125 });
  });

  test("adds the quintic term when a fifth coefficient is given", (): void => {
    // e enters as u w u w u e: 1/32 at the midpoint.
    const read = prepareMotionTrajectoryRotationCurve([
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 32, y: 64, z: -32 },
    ]);
    assert.deepEqual(read(0.5), { x: 1, y: 2, z: -1 });
  });
});
