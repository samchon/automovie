import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanArmReachJointsClampsOf } from "./humanArmReachJointsClampsOf";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanArmReachJointsClampsOf", () => {
  test("preserves in-range angles and clamps extreme out-of-range joint angles on upper, lower, and hand", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const clamps = humanArmReachJointsClampsOf(body);

    const neutralUpper = clamps.upper({
      bone: "rightUpperArm",
      flexion: 0,
      abduction: 0,
      twist: 0,
    });
    assert.equal(neutralUpper.flexion, 0);

    const extremeLower = clamps.lower({
      bone: "rightLowerArm",
      flexion: -90,
      abduction: 0,
      twist: 0,
    });
    // Elbow cannot hyperextend to -90 deg.
    assert.ok((extremeLower.flexion ?? 0) > -90);

    const extremeHand = clamps.hand({
      bone: "rightHand",
      flexion: 170,
      abduction: 0,
      twist: 0,
    });
    assert.ok((extremeHand.flexion ?? 0) < 170);
  });
});
