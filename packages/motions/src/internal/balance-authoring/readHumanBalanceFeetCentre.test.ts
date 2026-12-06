import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanBalanceFeetCentre } from "./readHumanBalanceFeetCentre";

describe("readHumanBalanceFeetCentre", (): void => {
  const bend: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const posture = (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieMotionHumanPosture => ({
    root: { x: 0.5, y: 0.9, z: -1 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs,
  });

  test("reads the mean of both planted ankles", (): void => {
    assert.deepEqual(
      readHumanBalanceFeetCentre(
        posture({
          leftLeg: { point: { x: 0.25, y: 0.0625, z: 0 }, bend },
          rightLeg: { point: { x: -0.25, y: 0.125, z: 0.5 }, bend },
        }),
      ),
      { x: 0, y: 0.09375, z: 0.25 },
    );
  });

  test("puts the root over the one goal's height when a leg carries none", (): void => {
    assert.deepEqual(
      readHumanBalanceFeetCentre(
        posture({ rightLeg: { point: { x: 9, y: 0.125, z: 9 }, bend } }),
      ),
      { x: 0.5, y: 0.125, z: -1 },
    );
  });

  test("puts the root on the floor when no leg carries a goal", (): void => {
    assert.deepEqual(readHumanBalanceFeetCentre(posture({})), {
      x: 0.5,
      y: 0,
      z: -1,
    });
  });
});
