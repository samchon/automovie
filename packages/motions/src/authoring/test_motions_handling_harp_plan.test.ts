import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The harp row stages an open-string passage on the author's score clock.
 *
 * Scenarios:
 * 1. Two MIDI pitches are plucked by their specified hands at unequal offsets.
 * 2. Each published touch meets its differently placed string. The displayed
 *    first pluck replays after a later read. Neither hand takes custody.
 * 3. A neighboring pitch with no string refuses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepare a two-note score through the public harp row and display its pose with the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Check literal freestanding material sites, score offsets, decisive event, custody, replay and adjacent missing-string refusal.
 * @evidence contracts/development/common.md#meaningful-documentation Names the score timing, two hand assignments, displayed contacts, replay and missing-string refusal.
 */
export async function test_motions_handling_harp_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const keys = [
    {
      name: "note1",
      time: 0.25,
      site: "string69",
      side: "right",
      point: { x: -0.24, y: 1.02, z: 0.34 },
    },
    {
      name: "note2",
      time: 0.625,
      site: "string72",
      side: "left",
      point: { x: 0.24, y: 1.02, z: 0.34 },
    },
  ] as const;
  const harp: IAutoMovieMotionHumanProp = {
    subject: "harp",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: keys.map(({ site, point }) =>
      testAffordance(site, "bar", point),
    ),
    fixed: true,
  };
  const params: AutoMovieMotionHumanHandling.IHarp = {
    prop: harp.subject,
    notes: [
      {
        pitch: 69,
        time: 0.25,
        duration: 0.25,
        side: "right",
        digit: "indexTip",
      },
      {
        pitch: 72,
        time: 0.625,
        duration: 0.25,
        side: "left",
        digit: "indexTip",
      },
    ],
    duration: 3,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IHarp> =
    motionActionContext(body, params, {
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints: {
          rightUpperArm: [35, 22, 0],
          rightLowerArm: [75, 0, 0],
          leftUpperArm: [35, 22, 0],
          leftLowerArm: [75, 0, 0],
        },
      },
      props: [harp],
      offset: 7,
    });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHandling.harp(
    context,
  );
  const play: number = motion.events.find(({ name }) => name === "play")!.time;
  TestValidator.equals("first pluck is decisive", motion.decisive, "note1");
  TestValidator.predicate(
    "the fixed action lasts 3 s",
    nclose(motion.end, 3, 1e-9),
  );
  TestValidator.equals("no hand takes instrument custody", motion.holds, []);
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const inputs: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>[] = motion.inputs.map(
    ({ target }) => AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const right: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexTip");
  const left: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "indexTip");
  for (const { name, time, site, point, side } of [keys[0], keys[1], keys[0]]) {
    const t: number = play + time;
    TestValidator.predicate(
      `${name} keeps its score onset`,
      nclose(
        motion.events.find((event) => event.name === name)?.time ?? -1,
        t,
        1e-9,
      ),
    );
    TestValidator.predicate(`${name} publishes an instantaneous material contact`,
      motion.contacts.some(({ start, end, part, support }) =>
        part === `${side}Hand` && support.kind === "prop" &&
        support.subject === harp.subject && support.point === site &&
        nclose(start * motion.end, t, 1e-9) && nclose(end * motion.end, t, 1e-9),
      ),
    );
    const pose: IAutoMoviePose = display(
      read(
        t,
        inputs.map((input) => input(t)),
      ),
    );
    TestValidator.predicate(`${name} displays at its string`,
      AutoMovieEngineVector3.distance((side === "left" ? left : right)(pose).point, point) <=
      AutoMovieEngineFilmTolerance.SITE,
    );
  }
  const absent: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanHandling.harp({
        ...context,
        params: { ...params, notes: [{ ...params.notes[0]!, pitch: 68 }] },
      }),
  );
  TestValidator.equals(
    "missing intermediate string",
    [absent?.kind, absent?.axis],
    ["affordance", "instrument.prop"],
  );
}
