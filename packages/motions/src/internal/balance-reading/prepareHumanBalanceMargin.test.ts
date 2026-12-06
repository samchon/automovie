import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareHumanBalanceMargin } from "./prepareHumanBalanceMargin";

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

describe("prepareHumanBalanceMargin", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("keeps a quiet stance's centre inside its base, nearer an edge than half a foot", () => {
    const margin: number = prepareHumanBalanceMargin(body)(standing);
    assert.ok(margin > 0 && margin < body.measure.footLength / 2);
  });

  test("reads the same margin wherever and however the stance stands on the floor", () => {
    const margin = prepareHumanBalanceMargin(body);
    const at: number = margin(standing);
    for (const posture of [
      carried(standing, { x: -3, y: 0, z: 7 }, 0),
      carried(standing, { x: 0, y: 0, z: 0 }, 37),
      carried(standing, { x: 1, y: 0, z: -2 }, -180),
    ])
      assert.ok(Math.abs(margin(posture) - at) < 1e-9);
  });
});
