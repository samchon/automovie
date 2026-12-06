import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanReach,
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

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * An arm goal's elbow follows its rule.
 *
 * On a trained m-average performer standing facing +Z, the right palm sent
 * to a world point 0.45 m ahead of the right shoulder at its height, laid
 * flat as a frame:
 *
 * 1. With no elbow, and with `strain`, the goal leaves the elbow to its least
 *    strain (`elbow: "strain"`).
 * 2. With `level`, the elbow is placed (`elbow: "placed"`) at the shoulder's
 *    height: a wrist at shoulder height leaves the elbow a circle about the
 *    level shoulder-to-wrist line, which crosses the shoulder's height.
 * 3. With `forearmLevel`, the elbow is placed at the wrist's height, which
 *    here is the shoulder's too.
 * 4. A leg's knee given a rule is refused with `parameter` on `knee`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each rule and the knee's refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the limb goals the reach trajectory builds for each rule.
 * @evidence contracts/development/testing.md#independent-expectations The level places are fixed by the circle's geometry for a wrist at the shoulder's height.
 */
export async function test_motions_authoring_reach_elbow(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const demand = body.poseResolution.prepareBones([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]);
  const shoulder = demand.map(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 1,
    hold: 0.5,
    release: 1,
  });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const rotation = AutoMovieEngineQuaternion.identity();
  function atContact(elbow?: IAutoMovieMotionHumanReach.IElbow) {
    const part = AutoMovieMotionHumanReach.arm(context, {
      phases,
      side: "right",
      stages: [
        {
          type: "goal",
          start: "contact",
          end: "release",
          touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface: "wrist" },
            target: {
              type: "world",
              transform: {
                position: { ...shoulder, z: shoulder.z + 0.45 },
                rotation,
              },
            },
            align: "frame",
          },
        },
      ],
      ...(elbow === undefined ? {} : { elbow }),
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const bones = demand.map(
      display(
        read(phases.time("contact"), [], undefined, context.entry.posture),
      ),
    );
    return {
      elbow: bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      wrist: bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      shoulder: bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    };
  }
  TestValidator.predicate(
    "the default and least-strain elbow coincide",
    vclose(atContact().elbow, atContact({ type: "strain" }).elbow, 1e-9),
  );
  const level = atContact({ type: "level" });
  TestValidator.predicate(
    "level places the elbow at the shoulder's height",
    Math.abs(level.elbow.y - level.shoulder.y) < 1e-3,
  );
  const forearm = atContact({ type: "forearmLevel" });
  TestValidator.predicate(
    "forearmLevel places the elbow at the wrist's height",
    Math.abs(forearm.elbow.y - forearm.wrist.y) < 1e-3,
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.leg(context, {
      phases,
      side: "right",
      knee: { type: "level" },
      stages: [
        {
          type: "goal",
          start: "contact",
          goal: {
            effector: { type: "foot", side: "right" },
            target: {
              type: "world",
              transform: {
                position: { x: shoulder.x, y: 0.3, z: 0.4 },
                rotation,
              },
            },
          },
        },
      ],
    }),
  );
  TestValidator.predicate(
    "a knee given an elbow rule is refused",
    refused?.kind === "parameter" && refused.axis === "knee",
  );
}
