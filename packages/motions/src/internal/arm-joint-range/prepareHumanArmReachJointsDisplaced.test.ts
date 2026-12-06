import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanArmReachJointsClampsOf } from "./humanArmReachJointsClampsOf";
import { prepareHumanArmReachJointsDisplaced } from "./prepareHumanArmReachJointsDisplaced";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmReachJointsDisplaced", () => {
  test("emits 9 ordered joint-axis displacements, zero at neutral and positive when exceeding ROM", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const read = prepareHumanArmReachJointsDisplaced(
      humanArmReachJointsClampsOf(body),
    );

    const neutral = read({
      upper: { bone: "rightUpperArm", flexion: 0, abduction: 0, twist: 0 },
      lower: { bone: "rightLowerArm", flexion: 20, abduction: 0, twist: 0 },
      effector: { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
    });
    assert.equal(neutral.length, 9);
    assert.deepEqual(
      neutral.map((d): string => `${d.part}.${d.axis}`),
      [
        "UpperArm.flexion",
        "UpperArm.abduction",
        "UpperArm.twist",
        "LowerArm.flexion",
        "LowerArm.abduction",
        "LowerArm.twist",
        "Hand.flexion",
        "Hand.abduction",
        "Hand.twist",
      ],
    );
    for (const d of neutral) assert.equal(d.degrees, 0);

    // Hyperextending the elbow (-50 deg) displaces LowerArm.flexion, and extreme wrist twist displaces LowerArm.twist.
    const exceeded = read({
      upper: { bone: "rightUpperArm", flexion: 0, abduction: 0, twist: 0 },
      lower: { bone: "rightLowerArm", flexion: -50, abduction: 0, twist: 0 },
      effector: { bone: "rightHand", flexion: 0, abduction: 0, twist: 170 },
    });
    assert.ok(exceeded[3]!.degrees > 0);
    assert.ok(exceeded[5]!.degrees > 0);
    // Hand twist is always zeroed before clamping because distal twist belongs to LowerArm.
    assert.equal(exceeded[8]!.degrees, 0);
  });
});
