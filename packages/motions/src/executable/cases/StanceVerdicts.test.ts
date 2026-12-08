import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { resolvedBones } from "../../internal/test/motions/resolvedBones";
import { StanceVerdicts } from "./StanceVerdicts";

describe("executable stance verdicts", () => {
  /**
   * The stance captures' verdicts: a joint's displayed clinical angles and the
   * included angle at a middle joint.
   *
   * Scenarios:
   *
   * 1. A knee flexed 40 with its other angles unset reads (40, 0, 0), and a hip the
   *    pose omits reads zeros.
   * 2. A hip at 1 m, a knee at 0.5 m and the ankle swung forward to a right angle
   *    include 90 degrees at the knee.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines default joint channel readings and the geometric included angle of a displayed limb.
   * @evidence contracts/development/testing.md#behavioral-verification Reads present, null and absent joint axes, then measures a knee in an independently laid right-angle fixture.
   * @evidence contracts/development/testing.md#independent-expectations The supplied flexion 40° remains and unset axes give zero. Perpendicular hip and ankle rays at the knee produce 90°.
   */
  test("The stance captures' verdicts: a joint's displayed clinical angles and the included angle at a middle joint", () => {
    const shown: Pick<Parameters<typeof StanceVerdicts.joint>[0], "pose"> = {
      pose: () => (): IAutoMoviePose => ({
        skeleton: "s",
        root: null,
        joints: [
          { bone: "leftLowerLeg", flexion: 40, abduction: null, twist: null },
        ],
      }),
    };
    assert.deepStrictEqual([
        StanceVerdicts.joint(shown, "a", "leftLowerLeg", 1.5),
        StanceVerdicts.joint(shown, "a", "leftUpperLeg", 2),
      ], [
        [40, 0, 0],
        [0, 0, 0],
      ], "set, unset and omitted");
    const bones: IAutoMovieResolvedBones = resolvedBones([
      ["leftUpperLeg", { x: 0, y: 1, z: 0 }],
      ["leftLowerLeg", { x: 0, y: 0.5, z: 0 }],
      ["leftFoot", { x: 0, y: 0.5, z: 0.5 }],
    ]);
    assert.ok(nclose(
        StanceVerdicts.prepareIncluded(
          { bones: () => () => bones },
          "a",
          "leftUpperLeg",
          "leftLowerLeg",
          "leftFoot",
        )(0),
        90,
        1e-9,
      ), "the right angle at the knee");
  });
});
