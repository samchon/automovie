import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareHumanJointPose } from "./compareHumanJointPose";

describe("compareHumanJointPose", () => {
  const joint = (
    bone: IAutoMovieJointPose["bone"],
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose => ({ bone, flexion, abduction, twist });

  test("orders by the bone's name in code units before any angle", () => {
    // "chest" < "leftUpperArm" < "spine" by UTF-16 code units.
    assert.equal(compareHumanJointPose(joint("chest", 90, 90, 90), joint("spine", 0, 0, 0)), -1);
    assert.equal(compareHumanJointPose(joint("spine", 0, 0, 0), joint("leftUpperArm", 0, 0, 0)), 1);
  });

  test("orders by flexion, then abduction, then twist, a neutral angle first", () => {
    const rows: readonly (readonly [IAutoMovieJointPose, IAutoMovieJointPose])[] = [
      [joint("spine", null, 9, 9), joint("spine", -90, 0, 0)],
      [joint("spine", 5, -1, 9), joint("spine", 5, 0, 0)],
      [joint("spine", 5, 0, null), joint("spine", 5, 0, -180)],
      [joint("spine", 5, 0, -0), joint("spine", 5, 0, 0)],
    ];
    for (const [lesser, greater] of rows)
      assert.deepStrictEqual(
        [compareHumanJointPose(lesser, greater), compareHumanJointPose(greater, lesser)],
        [-1, 1],
      );
    assert.equal(compareHumanJointPose(joint("spine", null, 2, 3), joint("spine", null, 2, 3)), 0);
  });
});
