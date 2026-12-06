import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanSettledJoints } from "./humanSettledJoints";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/*
 * `humanSettledJoints` is the set of joints whose range clamp gives back the
 * record it issued, so a displayed pose's final clamp may keep them: a joint
 * with no range or a box range, or a swing cone anchored at zero (each of its
 * axes' ranges holding zero), but neither a swing-twist joint nor a cone
 * anchored off zero, and never a digit or a toe, which later writers set.
 *
 * The body is built whole (`humanFixtureBody`) for its skeleton's ranges.
 *
 * Scenarios, the average man's skeleton:
 *
 * 1. No digit or toe is settled.
 * 2. Every other bone is settled exactly when its range is absent, a box, or a
 *    cone whose flexion and abduction ranges both hold zero, and is not a
 *    swing-twist joint.
 */
test("settles exactly the joints whose clamp returns its own record, never a digit or toe", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const settled: readonly AutoMovieHumanoidBone[] = humanSettledJoints(
    body.skeleton,
  );
  function holds(range: { min: number; max: number } | null): boolean {
    return range === null || (range.min <= 0 && range.max >= 0);
  }

  // 1. Digits and toes.
  assert.ok([...settled].every(
      (bone: AutoMovieHumanoidBone): boolean => !WRITTEN.test(bone),
    ), "no digit or toe");

  // 2. The rule.
  assert.ok(body.skeleton.bones
      .filter((bone: IAutoMovieBone): boolean => !WRITTEN.test(bone.bone))
      .every((bone: IAutoMovieBone): boolean => {
        const range: ReturnType<
          typeof AutoMovieEngineKinematics.getConstraint
        > = AutoMovieEngineKinematics.getConstraint(
          bone.bone,
          bone.constraint ?? null,
        );
        const expected: boolean =
          range === null ||
          ((range.swingTwist === undefined || range.swingTwist === null) &&
            (range.swingDeg === undefined ||
              range.swingDeg === null ||
              (holds(range.flexion) && holds(range.abduction))));
        return settled.includes(bone.bone) === expected;
      }), "settled by its range");
});

/** The digits and toes, written after the limbs outside the clamp. */
const WRITTEN: RegExp = /(Thumb|Index|Middle|Ring|Little|Toes)/u;
