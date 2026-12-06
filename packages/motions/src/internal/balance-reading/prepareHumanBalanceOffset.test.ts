import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareHumanBalanceOffset } from "./prepareHumanBalanceOffset";

/** The stance carried rigidly over the floor: shifted, then turned about +Y by `yaw` degrees about the world origin. */
function carried(
  posture: IAutoMovieMotionHumanPosture,
  shift: IAutoMovieVector3,
  yaw: number,
): IAutoMovieMotionHumanPosture {
  const half: number = (yaw * Math.PI) / 360;
  return prepareCarryHumanPosture({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })(posture)({
    position: shift,
    rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
  });
}

describe("prepareHumanBalanceOffset", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("reads a quiet stance's centre within a foot length of its base's middle", () => {
    assert.ok(Math.abs(prepareHumanBalanceOffset(body)(standing)) < body.measure.footLength / 2);
  });

  test("measures along the body's own heading, unchanged by where it stands or faces", () => {
    const offset = prepareHumanBalanceOffset(body);
    const at: number = offset(standing);
    for (const posture of [
      carried(standing, { x: 4, y: 0, z: -1 }, 0),
      carried(standing, { x: 0, y: 0, z: 0 }, 90),
      carried(standing, { x: -0.5, y: 0, z: 2 }, -63),
    ])
      assert.ok(Math.abs(offset(posture) - at) < 1e-9);
  });
});
