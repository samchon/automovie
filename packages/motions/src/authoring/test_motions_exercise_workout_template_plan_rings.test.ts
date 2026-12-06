import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { workoutTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/exercise/workoutTemplatePlanFixtures";

const { IDENTITY, time } = workoutTemplatePlanFixtures;

/**
 * Pin the fixed ring hang through both fixture sites.
 *
 * Scenarios:
 *
 * 1. Each hand grips its own ring at 0.5 s and retains it to 1.5 s.
 * 2. The hold and its terminal cut keep both rings under a different film
 *    offset, seed and action tempo.
 * 3. A dead hang uses two sites on the same bar. A zero ring hold refuses.
 *
 */
export async function test_motions_exercise_workout_template_plan_rings(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        ...entry,
        root: { ...entry.root, y: entry.root.y + 0.2 },
        joints: {
          ...entry.joints,
          leftUpperArm: [170, 0, 0],
          rightUpperArm: [170, 0, 0],
        },
        limbs: {},
      },
      supports: [],
    },
  );
  const props: readonly IAutoMovieMotionHumanProp[] = SIDES.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanProp => {
      const grip: IAutoMovieAffordance = {
        id: "grip",
        kind: "bar",
        extent: null,
        frame: {
          translation: AutoMovieMotionHumanHandFrame.prepareOfPose(
            body, side, "grip",
          )(staged.entry.pose).point,
          rotation: IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
      };
      return {
        subject: `${side}Ring`,
        fixed: true,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        points: {},
        affordances: [grip],
      };
    },
  );
  const params: AutoMovieMotionHumanWorkout.IHang = {
    left: { type: "site", entity: "leftRing", site: "grip" },
    right: { type: "site", entity: "rightRing", site: "grip" },
    approach: 0.5,
    hold: 1,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang> =
    motionActionContext(body, params, {
      pose: staged.entry.pose,
      posture: staged.entry.posture,
      supports: [],
      props,
      offset: 3,
      seed: "rings",
      tempo: 2,
    });
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanWorkout.hangRings(context);
  TestValidator.predicate(
    "ring events are fixed and action-local",
    nclose(time(plan, "supported"), 0.5) &&
      nclose(time(plan, "held"), 1.5) &&
      nclose(plan.end, 1.5),
  );
  TestValidator.equals(
    "the hang begins at supported",
    plan.decisive,
    "supported",
  );
  for (const side of SIDES) {
    const grip = plan.contacts.find(({ part }) => part === `${side}Hand`);
    TestValidator.equals(
      `${side} ring grip`,
      [grip?.kind, grip?.support],
      ["grip", { kind: "prop", subject: `${side}Ring`, point: "grip" }],
    );
    TestValidator.predicate(
      `${side} ring window`,
      grip !== undefined && nclose(grip.start * plan.end, 0.5) &&
        nclose(grip.end * plan.end, 1.5),
    );
  }
  TestValidator.equals("terminal cut keeps both grips", plan.interrupts.any, [
    {
      window: { start: "held", end: 1 },
      kind: "inertialize",
      entry: 0,
      keep: ["grip"],
    },
  ]);
  const bar: IAutoMovieMotionHumanProp = {
    ...props[0]!,
    subject: "bar",
    affordances: props.map(({ subject, affordances }) => ({
      ...affordances![0]!,
      id: subject,
    })),
  };
  const deadHang: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.deadHang(
    motionActionContext<AutoMovieMotionHumanWorkout.IHang>(
      body,
      {
        ...params,
        left: { type: "site", entity: "bar", site: "leftRing" },
        right: { type: "site", entity: "bar", site: "rightRing" },
      },
      {
        pose: staged.entry.pose,
        posture: staged.entry.posture,
        supports: [],
        props: [bar],
      },
    ),
  );
  TestValidator.equals(
    "the dead hang retains two grips on one bar",
    deadHang.contacts.filter(({ kind }) => kind === "grip").map(
      ({ support }) => support,
    ),
    [
      { kind: "prop", subject: "bar", point: "leftRing" },
      { kind: "prop", subject: "bar", point: "rightRing" },
    ],
  );
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanWorkout.hangRings({
        ...context,
        params: { ...params, hold: 0 },
      }),
  );
  TestValidator.equals(
    "zero ring hold",
    [refused?.kind, refused?.axis],
    ["parameter", "hold"],
  );
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
