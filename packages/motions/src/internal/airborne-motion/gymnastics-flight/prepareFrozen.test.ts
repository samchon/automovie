import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareFrozen } from "./prepareFrozen";

describe("prepareFrozen", () => {
  test("bakes solved limb goals into clinical joint angles, clears limb goals, and reproduces the world bones", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const resolve = prepareResolveHumanPosture(body);
    const bones = preparePoseBones(body);
    const base: IAutoMovieMotionHumanPosture = {
      root: { x: 0.2, y: 1.4, z: -0.3 },
      yaw: 20,
      pitch: -15,
      roll: 5,
      joints: { spine: [20, 0, 0], leftIndexProximal: [35, 0, 0] },
      limbs: {
        leftArm: {
          point: { x: 0.45, y: 1.35, z: 0.1 },
          bend: { x: 0.55, y: 1.15, z: -0.35 },
        },
      },
    };
    const frozen: IAutoMovieMotionHumanPosture = prepareFrozen(body)(base);

    assert.deepEqual(frozen.limbs, {});
    assert.equal(frozen.root, base.root);
    assert.equal(frozen.yaw, 20);
    assert.equal(frozen.pitch, -15);
    assert.equal(frozen.roll, 5);

    const before = bones(resolve(base).pose);
    const after = bones(resolve(frozen).pose);
    for (const index of [
      AutoMovieEngineBoneIndex.hips,
      AutoMovieEngineBoneIndex.spine,
      AutoMovieEngineBoneIndex.leftUpperArm,
      AutoMovieEngineBoneIndex.leftLowerArm,
      AutoMovieEngineBoneIndex.leftHand,
    ]) {
      assert.ok(
        AutoMovieEngineVector3.distance(before[index]!.worldPosition, after[index]!.worldPosition) <= 1e-4,
      );
    }
  });
});
