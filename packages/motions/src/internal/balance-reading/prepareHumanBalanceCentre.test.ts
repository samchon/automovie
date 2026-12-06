import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanBalanceCentre } from "./prepareHumanBalanceCentre";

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

describe("prepareHumanBalanceCentre", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("reads the same centre from a pose already resolved as from the posture", () => {
    const centre = prepareHumanBalanceCentre(body);
    const pose = prepareResolveHumanPosture(body)(standing).pose;
    assert.deepEqual(centre(standing, pose), centre(standing));
  });

  test("places a standing centre between the hips' height and the head, over the feet", () => {
    const at: IAutoMovieVector3 = prepareHumanBalanceCentre(body)(standing);
    assert.ok(at.y > 0.4 * body.measure.stature && at.y < 0.7 * body.measure.stature);
    assert.ok(Math.abs(at.x - standing.root.x) < 0.1);
    assert.ok(Math.abs(at.z - standing.root.z) < 0.1);
  });

  test("turns the centre with the stance turned over the floor", () => {
    const centre = prepareHumanBalanceCentre(body);
    const at = centre(standing);
    const turned = centre(carried(standing, { x: 0, y: 0, z: 0 }, 90));
    // A quarter turn about +Y takes (x, z) to (z, -x).
    assert.ok(Math.abs(turned.x - at.z) < 1e-9);
    assert.ok(Math.abs(turned.z + at.x) < 1e-9);
    assert.ok(Math.abs(turned.y - at.y) < 1e-9);
  });
});
