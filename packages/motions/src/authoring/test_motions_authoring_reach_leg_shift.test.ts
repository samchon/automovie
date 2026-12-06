import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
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
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A level leg-reach correction moves only as far as the target needs.
 *
 * Scenarios:
 * 1. A target past the right leg's horizontal range moves the root forward
 *    by the excess reach and keeps the opposite ankle at its entry plant.
 * 2. The root returns to its entered place by the explicit return instant.
 * 3. A knee placed at a reachable point leaves the supporting ankle planted.
 */
export async function test_motions_authoring_reach_leg_shift(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 1,
    hold: 0.5,
    release: 1,
  });
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const hip: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
  const { left, right }: typeof context.entry.feet = context.entry.feet;
  const reach: number = body.measure.thigh + body.measure.shank;
  const height: number = right.ankle.y + 0.12;
  const span: number = Math.sqrt(reach ** 2 - (hip.y - height) ** 2);
  const extra: number = 0.04;
  const ankle: IAutoMovieVector3 = {
    ...hip,
    y: height,
    z: hip.z + span + extra,
  };
  const sole = body.surfaces.sockets.soleRight;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    right.rotation,
    sole.normal,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    right.rotation,
    sole.forward ?? { x: 0, y: 0, z: 1 },
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(up, forward),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
    across,
    up,
    AutoMovieEngineVector3.cross(across, up),
  );
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.leg(
    context,
    {
      phases,
      side: "right",
      shift: true,
      stages: [
        {
          type: "goal",
          start: "contact",
          end: "release",
          touch: true,
          goal: {
            effector: { type: "foot", side: "right", point: "sole" },
            align: "frame",
            target: {
              type: "world",
              transform: {
                position: AutoMovieEngineVector3.add(
                  ankle,
                  AutoMovieEngineQuaternion.rotateVector(
                    right.rotation,
                    sole.point,
                  ),
                ),
                rotation,
              },
            },
          },
        },
      ],
      back: "end",
    },
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    { phases, base, parts: [part] },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const contact: IAutoMovieMotionHumanPosture = read(
    phases.time("contact"),
    [],
    undefined,
    context.entry.posture,
  );
  const displayed: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(contact),
  );
  const tolerance: number = 2 * AutoMovieEngineFilmTolerance.REFINEMENT;
  TestValidator.predicate(
    "the root shifts by the horizontal reach excess",
    vclose(
      contact.root,
      { ...context.entry.posture.root, z: context.entry.posture.root.z + extra },
      tolerance,
    ),
  );
  TestValidator.predicate(
    "the opposite ankle keeps its original plant",
    vclose(
      displayed[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      left.ankle,
      tolerance,
    ),
  );
  TestValidator.predicate(
    "the prepared course retains the opposite plant window",
    motion.contacts.some(({ part, kind, start, end }) =>
      part === "leftFoot" && kind === "plant" && start === 0 && end === 1,
    ),
  );
  TestValidator.predicate(
    "the reaching ankle arrives at the goal",
    vclose(
      displayed[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
      ankle,
      tolerance,
    ),
  );
  const returned: IAutoMovieMotionHumanPosture = read(
    AutoMovieEngineMath.adjacentFloat64(phases.end, false),
    [],
    undefined,
    context.entry.posture,
  );
  TestValidator.predicate(
    "the explicit return restores the entered root",
    nclose(returned.root.z, context.entry.posture.root.z, tolerance),
  );

  const knee: IAutoMovieVector3 = {
    ...hip,
    y: hip.y - body.measure.thigh * Math.cos(Math.PI / 6),
    z: hip.z + body.measure.thigh * Math.sin(Math.PI / 6),
  };
  const folded = AutoMovieMotionHumanReach.leg(context, {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        start: "contact",
        end: "release",
        touch: true,
        goal: {
          effector: { type: "knee", side: "right" },
          target: {
            type: "world",
            transform: {
              position: knee,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
        },
      },
    ],
    back: "end",
  });
  const foldedMotion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [folded],
  });
  const readFolded = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    foldedMotion,
  );
  const foldedPose: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(
      readFolded(phases.time("contact"), [], undefined, context.entry.posture),
    ),
  );
  TestValidator.predicate(
    "a knee lands at the authored point with the other leg planted",
    vclose(foldedPose[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition, knee, tolerance) &&
      vclose(foldedPose[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition, left.ankle, tolerance),
  );
}
