import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import { prepareBendLowerLower } from "./prepareBendLowerLower";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareBendLowerLower", () => {
  test("returns the input posture unchanged at zero ratio, pitch, and retreat", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const upright: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const lowerSquat = prepareBendLowerLower(body, "squat");
    assert.equal(lowerSquat(upright, 0, 0, 0), upright);
  });

  test("lowers hips, pitches trunk, applies lateral tilt, and lifts heels proportionally in a squat", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const upright: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const lowerSquat = prepareBendLowerLower(body, "squat");

    const half: IAutoMovieMotionHumanPosture = lowerSquat(
      upright,
      30,
      0.5,
      0.04,
      10,
    );
    const full: IAutoMovieMotionHumanPosture = lowerSquat(
      upright,
      30,
      1,
      0.04,
      10,
    );

    assert.ok(half.root.y < upright.root.y);
    assert.ok(full.root.y < half.root.y);
    assert.ok(full.pitch > upright.pitch);
    assert.ok(full.limbs.leftLeg !== undefined);
    assert.ok(full.limbs.rightLeg !== undefined);
    if (BEND_LOWER_HEEL.squat > 0) {
      assert.ok(
        Math.abs((full.joints.leftToes?.[0] ?? 0) - BEND_LOWER_HEEL.squat) <
          1e-9,
      );
      assert.ok(
        Math.abs(
          (half.joints.rightToes?.[0] ?? 0) - BEND_LOWER_HEEL.squat * 0.5,
        ) < 1e-9,
      );
    }

    const symmetric: IAutoMovieMotionHumanPosture = lowerSquat(
      upright,
      30,
      1,
      0.04,
      0,
    );
    assert.notDeepEqual(full.joints.spine, symmetric.joints.spine);
  });
});
