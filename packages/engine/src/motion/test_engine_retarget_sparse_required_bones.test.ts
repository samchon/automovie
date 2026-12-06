import { AutoMovieEngineMotionRetargeting } from "@automovie/engine";
import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { retargetValidationFixture } from "../../../../tooling/test-runner/src/support/engine/retargetValidationFixture";

const { motion, skeleton } = retargetValidationFixture;

/**
 * Retarget admission collects sparse articulated keys and explicit requirements.
 *
 * Scenarios:
 *
 * 1. The last of 33 keys adds the left upper arm. Explicit head and right hand
 *    requirements appear once each and all missing target bones sort by name.
 * 2. One collection read plus two source clock reads and two per adjacent pair
 *    bound the native keyframe list reads before the target refusal.
 * 3. A later call with neither the last joint nor the explicit requirements can
 *    retarget onto the same target rig.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public retarget operation with a typed sparse source, counts reads of its stable keyframe list, and observes ordered target findings and successful conversion on a subsequent clip.
 * @evidence contracts/development/testing.md#independent-expectations The target only contains hips and spine. Head and right hand are explicit requirements, and only the last source key contains the left upper arm. Source clock validation reads the list twice and twice per adjacent pair, leaving one list read for collecting the required bones.
 * @evidence contracts/development/common.md#meaningful-documentation Specifies the sparse joint, explicit requirements, expected public refusal order and an independent call without the requirements.
 */
export function test_engine_retarget_sparse_required_bones(): void {
  const source: IAutoMovieSkeleton = skeleton("source-rig", 30);
  const arm: IAutoMovieSkeleton["bones"][number] = source.bones[1]!;
  source.bones.push({ ...arm, bone: "head" }, { ...arm, bone: "rightHand" });
  const target: IAutoMovieSkeleton = skeleton("target-rig", 180);
  target.bones[1] = { ...target.bones[1]!, bone: "spine" };

  const clip: IAutoMovieMotion = motion(
    0,
    Array.from(
      { length: 33 },
      (_value: unknown, index: number): number => index / 32,
    ),
  );
  for (const keyframe of clip.keyframes.slice(0, -1)) keyframe.pose.joints = [];

  let reads: number = 0;
  const counted: IAutoMovieMotion = {
    ...clip,
    get keyframes(): IAutoMovieKeyframe[] {
      ++reads;
      return clip.keyframes;
    },
  };
  const refused: ReturnType<
    typeof AutoMovieEngineMotionRetargeting.retargetHumanoidMotion
  > = AutoMovieEngineMotionRetargeting.retargetHumanoidMotion({
    motion: counted,
    source,
    target,
    requiredBones: ["rightHand", "head", "rightHand"],
    contacts: { enabled: false },
  });
  if (refused.validation.success)
    throw new Error("Expected missing target joints.");
  TestValidator.equals(
    "late and explicit requirements are reported once in canonical order",
    refused.validation.violations
      .map((violation): string => violation.path)
      .filter((path: string): boolean => path.startsWith("$input.target.bones[")),
    [
      '$input.target.bones["head"]',
      '$input.target.bones["leftUpperArm"]',
      '$input.target.bones["rightHand"]',
    ],
  );
  TestValidator.predicate(
    `one required-bone collection read (${reads} total keyframe list reads)`,
    reads <= 1 + 2 * clip.keyframes.length,
  );

  clip.keyframes.at(-1)!.pose.joints = [];
  const accepted: ReturnType<
    typeof AutoMovieEngineMotionRetargeting.retargetHumanoidMotion
  > = AutoMovieEngineMotionRetargeting.retargetHumanoidMotion({
    motion: clip,
    source,
    target,
    contacts: { enabled: false },
  });
  TestValidator.equals(
    "a new call has no leftover bone requirements",
    { validation: accepted.validation, skeleton: accepted.motion?.skeleton },
    { validation: { success: true }, skeleton: "target-rig" },
  );
}
