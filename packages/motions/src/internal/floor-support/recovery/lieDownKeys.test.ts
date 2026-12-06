import type { IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lieDownKeys } from "./lieDownKeys";

describe("lieDownKeys", () => {
  const stood: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 }, yaw: 10, pitch: 2, roll: -1, joints: { spine: [3, 0, 0] }, limbs: {},
  };
  const entered: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.4, z: 0 }, yaw: 10, pitch: 30, roll: 4, joints: { leftLowerLeg: [-100, 0, 0] }, limbs: {},
  };
  const route: IAutoMovieMotionHumanLieDown.IPose[] = [
    { pitch: 60, roll: 0, joints: {} },
    { pitch: 90, roll: 0, joints: { chest: [1, 0, 0] } },
  ];

  test("starts from the frozen stand's tilt and joints when entered standing", () => {
    assert.deepEqual(lieDownKeys({ entered: null, stoodPose: stood, route }), [
      { pitch: 2, roll: -1, joints: { spine: [3, 0, 0] } },
      ...route,
    ]);
  });

  test("starts from the displayed entry's tilt and joints when entered low", () => {
    assert.deepEqual(lieDownKeys({ entered, stoodPose: stood, route }), [
      { pitch: 30, roll: 4, joints: { leftLowerLeg: [-100, 0, 0] } },
      ...route,
    ]);
  });
});
