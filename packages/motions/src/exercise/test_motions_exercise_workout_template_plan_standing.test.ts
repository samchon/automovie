import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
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
 * Pin the sequence of the standing workout's authored cues and supports.
 *
 * Scenarios:
 *
 * 1. Every row has its own first arrival and the expected release and end
 *    seconds for one repetition. The single-leg rows bear on the left foot.
 * 2. Two curls number their own cues and retain the right-hand load.
 *    Reading the first flexion after the second replays the same key.
 * 3. A chest stretch keeps a fixed hold when the action tempo changes.
 *    Staying on the last pose removes the release phase.
 * 4. Zero and fractional counts, a negative hold and an absent grip refuse.
 * 5. A calf raise pivots about the balls of both feet. The unloaded clean
 *    has separate extension, catch and rack cues.
 *
 */
export async function test_motions_exercise_workout_template_plan_standing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const [kind, arrival, when, release, end] of ROWS) {
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.workout(
        motionActionContext(body, { kind, count: 1 }),
      );
    TestValidator.predicate(
      `${kind} authored seconds`,
      nclose(time(plan, arrival), when) &&
        nclose(time(plan, "release"), release) &&
        nclose(time(plan, "relax"), end) &&
        nclose(plan.end, end),
    );
    TestValidator.equals(
      `${kind} planted feet`,
      plan.contacts.filter(({ kind }) => kind === "plant").map(
        ({ part }) => part,
      ),
      kind === "arabesque" || kind === "legSwings" || kind === "thighTrap"
        ? ["leftFoot"]
        : ["leftFoot", "rightFoot"],
    );
    TestValidator.predicate(
      `${kind} support lasts the exercise`,
      plan.contacts
        .filter(({ kind }) => kind === "plant")
        .every(({ start, end }) => nclose(start, 0) && nclose(end, 1)),
    );
  }

  const calf: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.workout(
    motionActionContext(body, { kind: "calfRaise", count: 1 }),
  );
  TestValidator.equals(
    "the heel lift keeps the two ball contacts",
    calf.contacts.filter(({ kind }) => kind === "plant").map(
      ({ socket }) => socket,
    ),
    ["ball", "ball"],
  );
  const clean: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.workout(
    motionActionContext(body, { kind: "powerClean", count: 1 }),
  );
  for (const [cue, seconds] of [
    ["extension1", 1.45], ["catch1", 1.75], ["rack1", 2.75], ["start1", 4.25],
  ] as const)
    TestValidator.predicate(`${cue} at its original stage`, nclose(time(clean, cue), seconds));
  TestValidator.equals("the clean names no held equipment", clean.holds, []);

  const mountain: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.mountainPose(
    motionActionContext(body, { sway: 0 }, { tempo: 2, offset: 5 }),
  );
  TestValidator.predicate(
    "mountain keeps its ten-second stand",
    nclose(mountain.end, 10),
  );
  TestValidator.equals(
    "mountain keeps the stand's cue",
    mountain.events.map(({ name }) => name),
    ["settled"],
  );

  const dumbbell: IAutoMovieMotionHumanProp = {
    subject: "dumbbell",
    fixed: false,
    frame: { position: { x: 0.3, y: 0.8, z: 0 }, rotation: IDENTITY },
    points: {},
  };
  const loaded: AutoMovieMotionHumanWorkout.ILoaded = {
    kind: "curl",
    count: 2,
    load: { prop: dumbbell.subject, hand: "right" },
  };
  const curlContext: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.ILoaded> =
    motionActionContext(body, loaded, {
      props: [dumbbell],
      holds: { right: dumbbell.subject },
    });
  const curl: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanWorkout.workout(curlContext);
  TestValidator.equals(
    "the second curl repeats the authored cue order",
    curl.events.map(({ name }) => name),
    [
      "enter",
      "curl1",
      "top1",
      "lower1",
      "down1",
      "curl2",
      "top2",
      "lower2",
      "down2",
      "release",
      "relax",
    ],
  );
  TestValidator.predicate(
    "the named load remains with the right hand",
    curl.contacts.some(({ part, kind, support, start, end }) =>
      part === "rightHand" && kind === "grip" && support.kind === "prop" &&
      support.subject === dumbbell.subject && nclose(start, 0) && nclose(end, 1),
    ),
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, curl);
  const first: IAutoMovieMotionHumanPosture =
    read(1.7, [], ["rightArm"], curlContext.entry.posture);
  read(3.8, [], ["rightArm"], curlContext.entry.posture);
  const replay: IAutoMovieMotionHumanPosture =
    read(1.7, [], ["rightArm"], curlContext.entry.posture);
  TestValidator.predicate(
    "the first curl replays its authored 140 degree elbow flexion",
    nclose(first.joints.rightLowerArm?.[0] ?? -1, 140) &&
      nclose(replay.joints.rightLowerArm?.[0] ?? -1, 140),
  );
  const stretch: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanWorkout.workout(
      motionActionContext(
        body,
        { kind: "chestStretch", hold: 2, stay: true },
        {
          offset: 10,
          tempo: 2,
          seed: "other",
        },
      ),
    );
  TestValidator.predicate(
    "tempo doubles entry time and leaves the hold at two seconds",
    nclose(time(stretch, "reachEnd1"), 3) &&
      nclose(stretch.end, 5) &&
      !stretch.events.some(({ name }) => name === "release"),
  );

  for (const [params, kind, axis] of [
    [{ kind: "curl", count: 0 }, "parameter", "count"],
    [{ kind: "curl", count: 1.5 }, "parameter", "count"],
    [{ kind: "chestStretch", hold: -0.01 }, "parameter", "hold"],
    [loaded, "affordance", "prop"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWorkout.workout(motionActionContext(body, params)),
    );
    TestValidator.equals(
      `${axis} refusal`,
      [refusal?.kind, refusal?.axis],
      [kind, axis],
    );
  }
}

/** One repetition's first arrival, release and ending in local seconds. */
const ROWS: readonly (readonly [
  kind: AutoMovieMotionHumanWorkout.Standing,
  arrival: string,
  when: number,
  release: number,
  end: number,
])[] = [
  ["arabesque", "reachEnd1", 1.5, 4.5, 6],
  ["armCircles", "front1", 0.65, 1.7, 2],
  ["backSquat", "bottom1", 2.6, 3.8, 4.6],
  ["bentOverRow", "top1", 1.7, 2.9, 3.7],
  ["calfRaise", "top1", 0.6, 1.7, 1.7],
  ["chestStretch", "reachEnd1", 1.5, 21.5, 23],
  ["chestTrap", "contact1", 0.3, 0.9, 0.9],
  ["closedHold", "reachEnd1", 1, 6, 7],
  ["curl", "top1", 1.7, 2.9, 3.7],
  ["deadlift", "bottom1", 1.5, 2.7, 2.7],
  ["frontRaise", "top1", 1.7, 2.9, 3.7],
  ["frontSquat", "bottom1", 2.6, 3.8, 4.6],
  ["gobletSquat", "bottom1", 2.6, 3.8, 4.6],
  ["goodMorning", "bottom1", 2.6, 3.8, 4.6],
  ["header", "contact1", 0.42, 0.72, 0.72],
  ["kettlebellSwing", "float1", 1.2, 1.7, 2.5],
  ["lateralRaise", "top1", 1.7, 2.9, 3.7],
  ["legSwings", "front1", 0.4, 1.3, 1.3],
  ["lowBlock", "blocked1", 0.6, 1.2, 1.6],
  ["overheadPress", "lockout1", 1.8, 2.8, 3.6],
  ["powerClean", "extension1", 1.45, 4.55, 5.55],
  ["risingBlock", "blocked1", 0.6, 1.2, 1.6],
  ["romanianDeadlift", "bottom1", 2.6, 3.8, 4.6],
  ["shrug", "top1", 1.4, 2.2, 3],
  ["streetRock", "up1", 0.75, 1, 1.5],
  ["thighTrap", "contact1", 0.3, 0.9, 0.9],
  ["tricepsExtension", "lockout1", 1.7, 2.9, 3.7],
  ["tricepsStretch", "reachEnd1", 1.5, 21.5, 23],
];
