import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The pointing command aims the displayed index and releases the hand.
 *
 * Scenarios:
 * 1. The pointing phalanx follows the authored world target at the contact,
 *    and the wrist is back at the entry after the release.
 * 2. A target behind the shoulder's frontal plane is refused on the target.
 */
export async function test_motions_authoring_reach_point(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entered: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const shoulder: IAutoMovieVector3 =
    entered[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 1,
    hold: 0.5,
    release: 1,
  });
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: { ...shoulder, z: shoulder.z + 0.9 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.point(
    context,
    {
      phases,
      times: { point: "contact", relax: "release" },
      side: "right",
      target,
    },
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const sample: IAutoMovieMotionFrameSample = {
    transform: target.transform,
    velocity: still,
    angularVelocity: still,
    acceleration: still,
  };
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function at(time: number): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(
      display(read(time, [sample], undefined, context.entry.posture)),
    );
  }
  const pointing: IAutoMovieResolvedBones = at(phases.time("contact"));
  const knuckle: IAutoMovieVector3 =
    pointing[AutoMovieEngineBoneIndex.rightIndexProximal]!.worldPosition;
  const middle: IAutoMovieVector3 =
    pointing[AutoMovieEngineBoneIndex.rightIndexIntermediate]!.worldPosition;
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(middle, knuckle),
  );
  const desired: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(target.transform.position, knuckle),
  );
  TestValidator.predicate(
    "the index phalanx points to the target",
    AutoMovieEngineVector3.dot(direction, desired) >=
      Math.cos(AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180),
  );
  TestValidator.predicate(
    "the hand returns to its displayed entry place",
    vclose(
      at(phases.time("release") + 0.1)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      entered[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      AutoMovieEngineFilmTolerance.REFINEMENT,
    ),
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.point(context, {
      phases,
      times: { point: "contact" },
      side: "right",
      target: {
        ...target,
        transform: {
          ...target.transform,
          position: { ...shoulder, z: shoulder.z - 0.3 },
        },
      },
    }),
  );
  TestValidator.predicate(
    "a point behind the shoulder is refused",
    refused?.kind === "reach" && refused.axis === "target",
  );
}
