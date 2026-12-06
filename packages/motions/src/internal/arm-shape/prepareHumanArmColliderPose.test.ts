import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmColliderPose } from "./prepareHumanArmColliderPose";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanArmColliderPose", () => {
  test("composes the local collider offset onto upper, lower, or hand world frames", () => {
    const rot90Y = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = {
      shoulder: { x: 1, y: 2, z: 0 },
      elbow: { x: 2, y: 2, z: 0 },
      wrist: { x: 3, y: 2, z: 0 },
      upper: ID,
      lower: rot90Y,
      hand: ID,
      probes: [],
    };

    const readLower = prepareHumanArmColliderPose({
      owner: "lower",
      bone: "rightLowerArm",
      part: 0,
      pose: { position: { x: 0, y: 0, z: 0.2 }, rotation: ID },
      shapes: [],
    });
    const out = readLower(placed);
    // 90 deg about +Y maps local +Z (0, 0, 0.2) to +X (0.2, 0, 0) from elbow (2, 2, 0).
    assert.ok(vclose(out.position, { x: 2.2, y: 2, z: 0 }, 1e-12));
    assert.ok(nclose(AutoMovieEngineQuaternion.angle(out.rotation, rot90Y), 0, 1e-12));
  });
});
