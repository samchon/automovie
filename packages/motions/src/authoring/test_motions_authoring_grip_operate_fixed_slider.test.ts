import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Keep the displayed hand on the fixed slider throughout its stroke.
 *
 * Scenarios:
 *
 * 1. Read the end, start, midpoint and end of a 40 mm stroke in that order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fixed slider and out-of-order samples.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the grip socket from the prepared operation's displayed posture.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's world origin and its straight +Z travel to derive the grip at each sample.
 */
export async function test_motions_authoring_grip_operate_fixed_slider(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const point: IAutoMovieVector3 = { x: -0.27, y: 1.24, z: 0.35 };
  const aim: IAutoMovieMotionHumanPerformanceAim.IResult = {
    point,
    normal: { x: 0, y: 0, z: 1 },
  };
  const travel: number = 0.04;
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    prepareAim: () => () => aim,
  };
  const plan: IAutoMovieMotionHumanGrip.IOperation =
    AutoMovieMotionHumanGrip.operate(context, {
      kind: {
        kind: "slider",
        at: { kind: "point", frame: "world", at: point },
        travel,
      },
    });
  const start: number =
    plan.events.find((event) => event.name === "strokeStart")!.time;
  const end: number =
    plan.events.find((event) => event.name === "strokeEnd")!.time;
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...plan,
    interrupts: {},
  });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const grip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "grip",
  );
  TestValidator.predicate(
    "the displayed grip follows the fixed slider when read out of order",
    [1, 0, 0.5, 1].every((share: number): boolean => {
      const t: number = start + (end - start) * share;
      const hand: IAutoMovieVector3 = grip(
        display(read(t, [], undefined, context.entry.posture)),
      ).point;
      return (
        AutoMovieEngineVector3.distance(hand, {
          ...point,
          z: point.z + travel * share,
        }) <= 2e-5
      );
    }),
  );
}
