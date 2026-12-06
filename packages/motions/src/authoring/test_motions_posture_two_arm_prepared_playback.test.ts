import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWork,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Two-arm playback reads prepared keys without reporting any fit or solve.
 *
 * Scenarios:
 *
 * 1. Prepare a two-palm meeting in front of a standing body.
 * 2. Sample between keys and revisit an earlier instant with no new work.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the operation counted during preparation and the interval sampled during playback.
 * @evidence contracts/development/testing.md#behavioral-verification Builds and reads the meeting through the public authoring and evaluator entries using the action context's work observer.
 * @evidence contracts/development/testing.md#independent-expectations Both arms need a key fit to approach the shared site. Prepared playback reports zero work even when the reader revisits an earlier time.
 */
export async function test_motions_posture_two_arm_prepared_playback(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const work: IAutoMovieMotionHumanWork[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    work: (item: IAutoMovieMotionHumanWork): void => {
      work.push(item);
    },
  };
  type Instant = "approach" | "arrive" | "separate";
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: 0.5, fixed: true, event: false },
        { name: "arrive", length: 0.5, fixed: true },
        { name: "separate", length: 0.5, fixed: true },
      ],
    });
  const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const left: IAutoMovieResolvedBone =
    entry[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const right: IAutoMovieResolvedBone =
    entry[AutoMovieEngineBoneIndex.rightUpperArm]!;
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [
        AutoMovieMotionHumanReach.meet(context, {
          phases,
          site: {
            type: "world",
            transform: {
              position: {
                x: (left.worldPosition.x + right.worldPosition.x) / 2,
                y: (left.worldPosition.y + right.worldPosition.y) / 2 - 0.16,
                z: (left.worldPosition.z + right.worldPosition.z) / 2 + 0.39,
              },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          contact: "palms",
          times: { contact: "arrive", release: "separate" },
        }),
      ],
      decisive: "contact",
    });
  const fitted: number = work.filter(
    (item: IAutoMovieMotionHumanWork): boolean =>
      item.command === "AutoMovieMotionHumanReach.meet" && item.kind === "fit",
  ).length;
  TestValidator.predicate("both arms fitted during preparation", fitted >= 2);

  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const preparedWork: number = work.length;
  for (const seconds of [0.25, 0.75, 1.25, 0.25])
    read(seconds, [], undefined, context.entry.posture);
  TestValidator.equals(
    "interior samples add no work",
    work.length,
    preparedWork,
  );
}
