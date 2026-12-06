import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Check the authored targets, cues and exit windows of everyday gesture and typing plans.
 *
 * Scenarios:
 *
 * 1. Pointing aims at the supplied frame and refuses an occupied hand.
 * 2. A nod preserves the stroke order, hold and retraction cut.
 * 3. A pause moves the following key and plan end while preserving standing supports.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the pointing target, gesture hold and typing pause.
 * @evidence contracts/development/testing.md#behavioral-verification The public plan entries expose target binding, cues and refusal paths.
 * @evidence contracts/development/testing.md#independent-expectations Authored frames and times fix the aim, retraction and key timing expectations.
 */
export async function test_motions_everyday_gesture_screen_plans(): Promise<void> {
  await checkPointing();
  await checkGesture();
  await checkTyping();
}

/**
 * Preserve the pointing phrase's authored target, cues and exit window.
 *
 * Scenarios:
 * 1. A right-hand phrase points at 0.75 s and returns to entry at 1.5 s.
 * 2. The right arm aims at the supplied frame without adding target contact.
 * 3. A hand holding a prop refuses before taking over the arm.
 */
async function checkPointing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(entry.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const params: AutoMovieMotionHumanEveryday.IPointAt = {
    side: "right",
    target: {
      type: "world",
      transform: {
        position: { x: shoulder.x, y: shoulder.y - 0.15, z: shoulder.z + 1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    approach: 0.75,
    recovery: 0.75,
  };
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanEveryday.pointAt({ ...entry, params });

  TestValidator.equals(
    "point and relax cues",
    plan.events.map(({ name }: IAutoMovieMotionEvent): string => name),
    ["point", "relax"],
  );
  TestValidator.predicate(
    "point and relax use the authored times",
    nclose(plan.events[0]!.time, 0.75) && nclose(plan.events[1]!.time, 1.5),
  );
  TestValidator.equals("decisive cue", plan.decisive, "point");
  TestValidator.predicate(
    "the phrase allows an exit at the final relax cue",
    nclose(plan.end, 1.5) &&
      plan.interrupts.any?.length === 1 &&
      plan.interrupts.any[0]?.window.start === "relax" &&
      plan.interrupts.any[0]?.window.end === 1,
  );
  const aim: IAutoMovieMotionHumanPreparedTrack | undefined = plan.tracks.find(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type === "aim",
  );
  TestValidator.predicate(
    "the pointing chain uses the supplied target",
    aim?.type === "aim" &&
      aim.chain.at(-1)?.bone === "rightIndexProximal" &&
      plan.inputs.some(
        (input): boolean => input.name === aim.input && input.target === params.target,
      ),
  );
  TestValidator.equals(
    "the phrase keeps both foot plants and touches no target",
    plan.contacts.map(({ part, kind }) => [part, kind]),
    [
      ["leftFoot", "plant"],
      ["rightFoot", "plant"],
    ],
  );
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanEveryday.pointAt({
        ...entry,
        params,
        entry: { ...entry.entry, holds: { right: "cup" } },
      }),
  );
  TestValidator.equals(
    "the holding hand refuses",
    [refusal?.kind, refusal?.axis],
    ["affordance", "side"],
  );
}

/**
 * Preserve the gesture's stroke, authored hold and retraction cut.
 *
 * Scenarios:
 * 1. A one-cycle nod exposes the gesture cues once in phase order.
 * 2. The 0.25 s hold lies between stroke end and the retraction cue.
 * 3. A following gesture may enter from retraction.
 */
async function checkGesture(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanGesture.IParams = {
    kind: "nod",
    count: 1,
    hold: 0.25,
  };
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanEveryday.gesture(
    motionActionContext(body, params),
  );
  TestValidator.equals(
    "the four gesture events in order",
    plan.events.map(({ name }): string => name),
    ["prepare", "strokeStart", "strokeEnd", "retract"],
  );
  const [prepare, start, end, retract] = plan.events;
  TestValidator.predicate(
    "the nod prepares, strokes, holds and retracts",
    nclose(prepare!.time, 0) &&
      prepare!.time < start!.time &&
      start!.time < end!.time &&
      nclose(retract!.time - end!.time, 0.25) &&
      retract!.time < plan.end,
  );
  TestValidator.equals(
    "a gesture can follow from retraction",
    plan.interrupts.gesture?.[0]?.window.start,
    "retract",
  );
}

/**
 * Preserve the typing clock, pause and standing supports at the public entry.
 *
 * Scenarios:
 * 1. Two letters give two press events, starting at the 0.3 s lead.
 * 2. A 0.25 s pause after the first key moves only the second key and the end.
 * 3. A pause after the last key refuses at `pauseAfter.key`.
 */
async function checkTyping(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanTypeText.IParams = {
    keyboard: "keyboard",
    text: "fj",
  };
  const keyboard: IAutoMovieMotionHumanProp = {
    subject: "keyboard",
    frame: {
      position: {
        x: 0,
        y: body.measure.shoulderHeight - body.measure.upperArm - 0.005,
        z:
          body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.z +
          body.measure.forearm +
          0.5 * body.measure.hand,
      },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    },
    points: {},
    affordances: [
      {
        id: "homeRow",
        kind: "surface",
        frame: AutoMovieEngineTransform.identity(),
        extent: null,
      },
      {
        id: "keys",
        kind: "surface",
        frame: AutoMovieEngineTransform.identity(),
        extent: null,
        width: 0.25,
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams> =
    motionActionContext(body, params, { props: [keyboard] });
  const straight: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanEveryday.typeText(context);
  const paused: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanEveryday.typeText(
    {
      ...context,
      params: { ...params, pauseAfter: { key: 1, duration: 0.25 } },
    },
  );
  for (const plan of [straight, paused]) {
    TestValidator.equals(
      "one event per key in text order",
      plan.events.map(({ name }: IAutoMovieMotionEvent): string => name),
      ["press1", "press2"],
    );
    TestValidator.predicate(
      "the first press follows the lead and the second precedes the end",
      nclose(plan.events[0]!.time, 0.3) &&
        plan.events[0]!.time < plan.events[1]!.time &&
        plan.events[1]!.time < plan.end,
    );
    TestValidator.equals(
      "both feet stay planted while typing",
      plan.contacts.map(({ part, kind }) => [part, kind]),
      [
        ["leftFoot", "plant"],
        ["rightFoot", "plant"],
      ],
    );
    TestValidator.predicate(
      "both plants last through typing",
      plan.contacts.every(
        ({ start, end }): boolean => nclose(start, 0) && nclose(end, 1),
      ),
    );
  }
  TestValidator.predicate(
    "the pause adds 0.25 s only after the first press",
    nclose(paused.events[1]!.time - straight.events[1]!.time, 0.25) &&
      nclose(paused.end - straight.end, 0.25),
  );
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanEveryday.typeText({
        ...context,
        params: { ...params, pauseAfter: { key: 2, duration: 0.25 } },
      }),
  );
  TestValidator.equals(
    "a pause must be followed by another key",
    [refusal?.kind, refusal?.axis],
    ["parameter", "pauseAfter.key"],
  );
}
