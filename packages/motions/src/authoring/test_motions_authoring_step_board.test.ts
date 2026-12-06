import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Boarding joins a world plant to a moving deck material point.
 *
 * Scenarios:
 *
 * 1. At the lead contact the foot's forward velocity matches a deck gliding at
 *    0.12 m/s. Both ankles then travel with the deck after their own landings.
 * 2. Swapping two cues refuses their order. Moving both seats three metres
 *    beyond the entry refuses the required step distance.
 * 3. Entering after action time zero preserves both ankle positions at the
 *    supplied entry second on a moving departure deck.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios give the contact clock, carrier speed and refusal inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluate the board part against live deck frames and resolve the committed ankles from the resulting pose.
 * @evidence contracts/development/testing.md#independent-expectations The deck's constant translation gives the expected touchdown velocity and subsequent displacement directly.
 */
export async function test_motions_authoring_step_board(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const deck: IAutoMovieMotionHumanProp = {
    subject: "deck",
    points: {
      left: {
        point: {
          ...standing.entry.feet.left.ankle,
          y: 0,
          z: standing.entry.feet.left.ankle.z + 0.1,
        },
        normal: { x: 0, y: 1, z: 0 },
      },
      right: {
        point: {
          ...standing.entry.feet.right.ankle,
          y: 0,
          z: standing.entry.feet.right.ankle.z + 0.1,
        },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
    frame: deckAt(0),
    motion: deckAt,
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [deck] },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.15, fixed: true },
      { name: "lift", length: 0.35, fixed: true },
      { name: "lead", length: 0.5, fixed: true },
      { name: "boarded", length: 0.7, fixed: true },
    ],
  });
  const onto: IAutoMovieMotionHumanStep.IBoard["onto"] = {
    left: { type: "site", entity: "deck", site: "left" },
    right: { type: "site", entity: "deck", site: "right" },
  };
  const request: IAutoMovieMotionHumanStep.IBoard<"start" | "end" | "wait" | "lift" | "lead" | "boarded"> = {
    phases,
    onto,
    lead: "left",
    start: "lift",
    time: "lead",
    end: "boarded",
  };
  const base = AutoMovieMotionHumanStep.board(context, request);
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = prepareAnkles(context, motion);
  const left: number = AutoMovieEngineBoneIndex.leftFoot;
  const lead: number = phases.time("lead");
  const landed = read(lead)[left]!.worldPosition;
  const h: number = 1e-4;
  TestValidator.equals(
    "sole touchdown inherits deck velocity",
    nclose((landed.z - read(lead - h)[left]!.worldPosition.z) / h, SPEED, 1e-3),
    true,
  );
  const from = read(1.05);
  const to = read(1.45);
  for (const foot of ["leftFoot", "rightFoot"] as const) {
    const index: number = AutoMovieEngineBoneIndex[foot];
    TestValidator.equals(
      `${foot} stays fixed to the carrier`,
      nclose(
        to[index]!.worldPosition.z - from[index]!.worldPosition.z,
        0.4 * SPEED,
        1e-6,
      ),
      true,
    );
  }
  TestValidator.equals(
    "both terminal plants name their supporting site",
    motion.contacts
      .filter(({ support }) => support.kind === "prop" && support.subject === "deck")
      .map(({ part }) => part)
      .sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
    ["leftFoot", "rightFoot"],
  );

  const backward = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.board(context, { ...request, time: "wait" }),
  );
  TestValidator.equals(
    "unordered cues identify the lead time",
    backward?.axis,
    "time",
  );
  const distant = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.board(context, {
      ...request,
      onto: {
        left: { type: "world", transform: deckAt(25) },
        right: { type: "world", transform: deckAt(25) },
      },
    }),
  );
  TestValidator.equals(
    "a long transfer identifies the landing",
    distant?.axis,
    "onto",
  );

  const entered: IAutoMovieMotionHumanActionContext = {
    ...context,
    entry: {
      ...context.entry,
      time: 0.1,
      supports: [
        {
          part: "leftFoot",
          kind: "plant",
          support: { kind: "prop", subject: "deck" },
        },
        {
          part: "rightFoot",
          kind: "plant",
          support: { kind: "prop", subject: "deck" },
        },
      ],
    },
  };
  const departure = AutoMovieMotionHumanAuthoring.prepare(entered, {
    phases,
    base: AutoMovieMotionHumanStep.board(entered, request),
    parts: [],
  });
  const atEntry: IAutoMovieResolvedBones =
    prepareAnkles(entered, departure)(entered.entry.time);
  for (const side of ["left", "right"] as const)
    TestValidator.predicate(
      `${side} ankle keeps its entered position on the moving source`,
      nclose(
        atEntry[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition.z,
        entered.entry.feet[side].ankle.z,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
}

/** Read the two ankles from the joints written by the evaluator. */
function prepareAnkles(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
): (t: number) => IAutoMovieResolvedBones {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body, entry.pose);
  const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  return (t: number): IAutoMovieResolvedBones => feet.map(
    display(
      sample(
        t,
        inputs.map((input) => input(t)),
        undefined,
        entry.posture,
      ),
    ),
  );
}

const SPEED: number = 0.12;

/** The deck translates without turning. */
function deckAt(t: number): IAutoMovieRigidTransform {
  return {
    position: { x: 0, y: 0, z: SPEED * t },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}
