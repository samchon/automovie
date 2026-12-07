import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanGazeAim", () => {
  test("leaves trunk, head, and eyes untouched at zero weights and turns symmetrically toward left and right targets", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const aim = prepareHumanGazeAim(body, "trunk");
    const targetLeft = { x: 2, y: 1.6, z: 3 };
    const targetRight = { x: -2, y: 1.6, z: 3 };

    const zeroed = aim(standing, targetLeft, { trunk: 0, head: 0, eyes: 0 });
    assert.deepEqual(zeroed.joints.chest, standing.joints.chest ?? [0, 0, 0]);
    assert.deepEqual(zeroed.joints.spine, standing.joints.spine ?? [0, 0, 0]);
    assert.deepEqual(zeroed.joints.head, standing.joints.head ?? [0, 0, 0]);

    const fullLeft = aim(standing, targetLeft, { trunk: 1, head: 1, eyes: 1 });
    const fullRight = aim(standing, targetRight, { trunk: 1, head: 1, eyes: 1 });
    // Mirror symmetry across the sagittal plane (x -> -x flips twist signs).
    assert.ok(fullLeft.joints.head![2] > 0);
    assert.ok(nclose(fullLeft.joints.head![2], -fullRight.joints.head![2], 1e-6));
    assert.ok(nclose(fullLeft.joints.chest![2], -fullRight.joints.chest![2], 1e-6));
    assert.ok(nclose(fullLeft.joints.leftEye![2], -fullRight.joints.rightEye![2], 1e-6));

    // "eyes" recruitment leaves chest and spine twist unchanged.
    const eyesOnly = prepareHumanGazeAim(body, "eyes")(
      standing,
      targetLeft,
      { trunk: 1, head: 1, eyes: 1 },
    );
    assert.deepEqual(eyesOnly.joints.chest, standing.joints.chest ?? [0, 0, 0]);
    assert.deepEqual(eyesOnly.joints.spine, standing.joints.spine ?? [0, 0, 0]);
  });
});
