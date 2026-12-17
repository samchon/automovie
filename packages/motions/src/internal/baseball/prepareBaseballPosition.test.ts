import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBaseballPosition } from "./prepareBaseballPosition";
import { AutoMovieMotionHumanHandFrame } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

async function contextOf(
  params: IAutoMovieMotionHumanBaseball.IParams,
): Promise<IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return { ...motionActionContext(body, params), dominance: { hand: "right", foot: "right" } };
}

/**
 * A fielder without a ball fits both arms and publishes the ready cue once.
 */
test("prepares a ground-ball position with both arms and the ready cue", async (): Promise<void> => {
  const result: ReturnType<typeof prepareBaseballPosition> = prepareBaseballPosition(
    await contextOf({ kind: "groundBall", hold: 0.4 }),
  );
  assert.ok(result.success);
  const names: string[] = result.value.events.map(({ name }) => name);
  assert.equal(names.filter((name: string): boolean => name === "ready").length, 1);
  assert.ok(names.indexOf("set") < names.indexOf("ready"));
  assert.ok(names.indexOf("ready") < names.indexOf("relax"));
});

/**
 * A fielder held at the ready (`relax: 0`) freezes the bare palm on the glove
 * as the body shows it at `ready`: lowered, with the glove arrived. The
 * displayed bare palm lies a ball's diameter straight above the displayed
 * glove palm there, within the arm planner's contact tolerance, facing it
 * with its fingers along the glove's.
 */
test("holds the bare palm over the displayed glove at ready when relax is 0", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams> =
    await contextOf({ kind: "groundBall", hold: 0.4, relax: 0 });
  const result: ReturnType<typeof prepareBaseballPosition> = prepareBaseballPosition(context);
  assert.ok(result.success);
  const ready: number | undefined = result.value.events.find(
    ({ name }): boolean => name === "ready",
  )?.time;
  assert.ok(ready !== undefined);
  const posture: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanEvaluator.prepareRead(
    context.body,
    result.value,
  )(ready, [], undefined, context.entry.posture);
  const pose: IAutoMoviePose = AutoMovieMotionHumanPosture.prepareDisplay(
    context.body,
    context.entry.pose,
  )(posture);
  // The glove's palm site, and the bare palm as its flat hand bears it.
  const glove = AutoMovieMotionHumanHandFrame.prepareOfPose(context.body, "left", "palm")(pose);
  const bare = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    "right",
    "palm",
    "flat",
  )(pose);
  // A regulation ball's diameter, from its 9.125 in circumference.
  const ball: number = (9.125 * 0.0254) / Math.PI;
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;
  const gap: number = AutoMovieCoreVector3.distance(
    bare.point,
    AutoMovieCoreVector3.add(glove.point, { x: 0, y: ball, z: 0 }),
  );
  assert.ok(gap <= tolerance, `bare palm ${(1000 * gap).toFixed(3)} mm off the displayed glove`);
  // The palms face each other, the bare fingers along the glove's.
  const degrees = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
    (AutoMovieCoreVector3.angleBetween(a, b) * 180) / Math.PI;
  const across = (frame: IAutoMovieMotionHumanHand.IFrame): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(
      frame.forward,
      AutoMovieCoreVector3.scale(frame.normal, AutoMovieCoreVector3.dot(frame.forward, frame.normal)),
    );
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
  const facing: number = degrees(bare.normal, AutoMovieCoreVector3.scale(glove.normal, -1));
  assert.ok(facing <= angle, `bare palm turns ${facing.toFixed(3)} degrees off facing the glove`);
  const fingers: number = degrees(across(bare), across(glove));
  assert.ok(fingers <= angle, `bare fingers turn ${fingers.toFixed(3)} degrees off the glove's`);
});

/**
 * A negative hold refuses before any arm is fitted.
 */
test("refuses a negative hold on the hold parameter", async (): Promise<void> => {
  const result: ReturnType<typeof prepareBaseballPosition> = prepareBaseballPosition(
    await contextOf({ kind: "groundBall", hold: -1 }),
  );
  assert.equal(result.success, false);
  assert.ok(!result.success && result.errors.some((error) => JSON.stringify(error).includes("hold")));
});
