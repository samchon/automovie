import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareHumanArmReachJointsAliased } from "./prepareHumanArmReachJointsAliased";

describe("prepareHumanArmReachJointsAliased", () => {
  const aliased = prepareHumanArmReachJointsAliased({
    flexion: { min: -60, max: 180 },
    abduction: { min: -30, max: 90 },
    twist: { min: -90, max: 90 },
  });

  test("keeps angles inside their ranges and reads others at the full-turn alias inside", () => {
    assert.deepEqual(
      aliased({ bone: "rightUpperArm", flexion: 350, abduction: 20, twist: -300 }),
      { bone: "rightUpperArm", flexion: -10, abduction: 20, twist: 60 },
    );
  });

  test("takes the alias nearest the range when none lies inside", () => {
    // 150 and -210 both miss [-30, 90]; 150 lies 60 above, -210 180 below.
    const out = aliased({ bone: "rightUpperArm", flexion: 0, abduction: 150, twist: 0 });
    assert.equal(out.abduction, 150);
  });

  test("reads an immobile joint's angles at the alias nearest zero", () => {
    assert.deepEqual(
      prepareHumanArmReachJointsAliased(null)({
        bone: "rightHand",
        flexion: 359,
        abduction: -361,
        twist: 0,
      }),
      { bone: "rightHand", flexion: -1, abduction: -1, twist: 0 },
    );
  });

  test("reads each joint angle at the equivalent turn nearest its own range", () => {
    const alias = prepareHumanArmReachJointsAliased({
      flexion: { min: -20, max: 20 },
      abduction: { min: 10, max: 20 },
      twist: null,
    });
    assert.deepEqual(
      alias({
        bone: "rightUpperArm", flexion: 350, abduction: -350, twist: null,
      }),
      { bone: "rightUpperArm", flexion: -10, abduction: 10, twist: 0 },
    );
  });
});
