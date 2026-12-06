import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { StanceVerdicts } from "./StanceVerdicts";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { resolvedBones } from "../../../../../tooling/test-runner/src/support/motions/resolvedBones";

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
export function test_motions_executable_stance_verdicts(): void {
  const shown: Pick<Parameters<typeof StanceVerdicts.joint>[0], "pose"> = {
    pose: () => (): IAutoMoviePose => ({
      skeleton: "s",
      root: null,
      joints: [
        { bone: "leftLowerLeg", flexion: 40, abduction: null, twist: null },
      ],
    }),
  };
  TestValidator.equals(
    "set, unset and omitted",
    [
      StanceVerdicts.joint(shown, "a", "leftLowerLeg", 1.5),
      StanceVerdicts.joint(shown, "a", "leftUpperLeg", 2),
    ],
    [
      [40, 0, 0],
      [0, 0, 0],
    ],
  );
  const bones: IAutoMovieResolvedBones = resolvedBones([
    ["leftUpperLeg", { x: 0, y: 1, z: 0 }],
    ["leftLowerLeg", { x: 0, y: 0.5, z: 0 }],
    ["leftFoot", { x: 0, y: 0.5, z: 0.5 }],
  ]);
  TestValidator.predicate(
    "the right angle at the knee",
    nclose(
      StanceVerdicts.prepareIncluded(
        { bones: () => () => bones },
        "a",
        "leftUpperLeg",
        "leftLowerLeg",
        "leftFoot",
      )(0),
      90,
      1e-9,
    ),
  );
}
