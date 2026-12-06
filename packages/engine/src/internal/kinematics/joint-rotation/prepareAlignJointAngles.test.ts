import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAlignJointAngles } from "./prepareAlignJointAngles";

describe("prepareAlignJointAngles", () => {
  test("moves each angle by whole turns into its own interval", () => {
    const align = prepareAlignJointAngles({
      flexion: { min: 90, max: 180 },
      abduction: { min: -30, max: 30 },
      twist: { min: -180, max: -90 },
    });
    // 480 - 360 = 120, 350 - 360 = -10 and 220 - 360 = -140.
    assert.deepEqual(align({ flexion: 480, abduction: 350, twist: 220 }), { flexion: 120, abduction: -10, twist: -140 });
  });

  test("keeps angles already inside their intervals", () => {
    const align = prepareAlignJointAngles({ flexion: { min: -10, max: 10 }, abduction: { min: -10, max: 10 }, twist: { min: -10, max: 10 } });
    assert.deepEqual(align({ flexion: 4, abduction: -6, twist: 10 }), { flexion: 4, abduction: -6, twist: 10 });
  });

  test("takes the alias nearest an interval no alias reaches", () => {
    // An immobile axis admits only 0: 359 is 1 above a turn, so -1 is nearest.
    const align = prepareAlignJointAngles({ flexion: null, abduction: { min: 0, max: 10 }, twist: { min: 0, max: 10 } });
    const aligned = align({ flexion: 359, abduction: 5, twist: 5 });
    assert.equal(aligned.flexion, -1);
  });
});
