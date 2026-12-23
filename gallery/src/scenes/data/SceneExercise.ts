import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRitual as Ritual,
  AutoMovieMotionHumanStretching as Stretching,
  type AutoMovieMotionHumanDrill as Drill,
  type AutoMovieMotionHumanWorkout as Workout,
} from "@automovie/motions";

import { SceneBuild } from "./SceneBuild";

const { act }: typeof SceneBuild = SceneBuild;

/** Seconds from the stand into the start position of a set, and back. */
const SETTLE: number = 0.5;

/** Seconds of the stand on both feet around a held drill. */
const DRILL_EDGE: number = 0.3;

/** Seconds into a stretch, and out of it. */
const DRILL_REACH: number = 1.5;

/** Metres a foot clears the floor in a lunge. */
const LUNGE_LIFT: number = 0.06;

/** Seconds of the step into a long stance, into its pose and out of it. */
const LONG_STANCE = { step: 0.8, sink: 0.7, rise: 0.7 } as const;

/** Metres a foot clears the edge of a box. */
const BOX_LIFT: number = 0.08;

/** Rows that start from the plain stand, so that no start position has to be taken. */
const FROM_STAND: ReadonlySet<Workout.Standing> = new Set<Workout.Standing>([
  "arabesque", "calfRaise", "chestStretch", "closedHold", "tricepsStretch",
]);

/**
 * The exercises that scenes play, stated by their name, count and seconds.
 *
 * The motion package owns how a body does each of them. The seconds and the
 * counts are the scenes' own.
 */
export namespace SceneExercise {
  /** Seconds of the way down, at the lowest position and of the way up. */
  export type Tempo = readonly [down: number, held: number, up: number];

  /**
   * Repeat a standing row with empty hands.
   *
   * @param kind The row.
   * @param count The repetitions.
   * @param tempo Its seconds.
   * @param side The side that works, where the row has one.
   * @returns The action.
   */
  export function row(
    kind: Workout.Standing,
    count: number,
    tempo: Tempo,
    side?: AutoMovieHumanSide,
  ): SceneBuild.Action {
    return act("workout", {
      kind, count, tempo: tempoOf(tempo), pause: 0,
      ...(FROM_STAND.has(kind) ? {} : { enter: SETTLE, release: SETTLE }),
      ...(side === undefined ? {} : { side }),
    });
  }

  /**
   * Lift the knees in turn, or kick the heels up behind.
   *
   * @param kind The drill.
   * @param count The lifts of both legs together.
   * @param seconds The seconds of a leg up, and of it down.
   * @returns The action. The right leg rises first.
   */
  export function legs(kind: "highKnees" | "buttKicks", count: number, seconds: number): SceneBuild.Action {
    return act("exercise", { kind, count, side: "right", tempo: tempoOf([seconds, 0, seconds]), pause: 0 });
  }

  /**
   * Jump the feet apart with the arms overhead, and together again.
   *
   * @param count The jumps out and back.
   * @returns The action.
   */
  export function jumpingJacks(count: number): SceneBuild.Action {
    const flight: number = 0.18;
    const bounce: number = 0.5;
    return act("exercise", {
      kind: "jumpingJack", count, enter: SETTLE, flight, bounce, pause: bounce,
      tempo: tempoOf([flight, bounce, flight]),
    });
  }

  /**
   * Step into a lunge and back.
   *
   * @param count The repetitions.
   * @param tempo Their seconds, each step included.
   * @param side The leg that steps.
   * @param kind A plain lunge on one leg, or one with a turn of the trunk on each leg in turn.
   * @returns The action.
   */
  export function lunge(
    count: number,
    tempo: Tempo,
    side: AutoMovieHumanSide,
    kind: "lunge" | "lungeTwist" = "lunge",
  ): SceneBuild.Action {
    return act("exercise", {
      kind, count, side, tempo: tempoOf(tempo), pause: SETTLE / 2, lift: LUNGE_LIFT, alternate: kind === "lungeTwist",
    });
  }

  /**
   * Lower and rise with one foot ahead of the other.
   *
   * @param count The repetitions.
   * @param tempo Their seconds.
   * @param side The leg ahead.
   * @returns The action.
   */
  export function splitSquat(count: number, tempo: Tempo, side: AutoMovieHumanSide): SceneBuild.Action {
    return act("exercise", {
      kind: "splitSquat", count, side, tempo: tempoOf(tempo), pause: 0, enter: SETTLE, release: SETTLE, lift: LUNGE_LIFT,
    });
  }

  /**
   * Step up onto a box and down again.
   *
   * @param count The repetitions.
   * @param box The box's top.
   * @param side The leg that steps up first.
   * @returns The action.
   */
  export function stepUp(
    count: number,
    box: IAutoMovieMotionFrameTargetSite,
    side: AutoMovieHumanSide,
  ): SceneBuild.Action {
    return act("stepUp", { count, side, box, tempo: tempoOf([1, 0, 1]), pause: 0, step: 1, lift: BOX_LIFT });
  }

  /**
   * Squat to level thighs with the arms ahead.
   *
   * @param count The repetitions.
   * @returns The action.
   */
  export function squats(count: number): SceneBuild.Action {
    return drill("squat", "right", { count, reach: 2, hold: 0, back: 1 });
  }

  /**
   * Hold a stretch over the standing feet.
   *
   * @param kind The stretch.
   * @param side The arm or leg that is stretched.
   * @param hold Its seconds.
   * @returns The action.
   */
  export function stretch(
    kind: Exclude<Drill.Kind, "squat" | "kneeRaise">,
    side: AutoMovieHumanSide,
    hold: number,
  ): SceneBuild.Action {
    return drill(kind, side, { count: 1, reach: DRILL_REACH, hold, back: DRILL_REACH });
  }

  /**
   * Stretch the calf of the right leg, stepped behind.
   *
   * @param holdSeconds The seconds of the stretch.
   * @returns The action.
   */
  export function calf(holdSeconds: number): SceneBuild.Action {
    return act("calfStretch", { ...Stretching.STANDING.calf, side: "right", holdSeconds, pace: LONG_STANCE });
  }

  /**
   * Hold one of yoga's poses over a long stance, the right foot ahead.
   *
   * @param kind The pose.
   * @param holdSeconds The seconds of the pose.
   * @returns The action.
   */
  export function longStance(kind: "warriorOne" | "warriorTwo" | "triangle", holdSeconds: number): SceneBuild.Action {
    const held = { side: "right", holdSeconds, pace: LONG_STANCE } as const;
    return kind === "triangle"
      ? act("trianglePose", { ...Stretching.STANDING.triangle, ...held })
      : act("meditateAndYogaPoses", { ...Ritual.POSES[kind], ...held });
  }

  /**
   * Stand on the left leg as a tree, the palms joined overhead.
   *
   * @param holdSeconds The seconds of the pose.
   * @returns The action.
   */
  export function tree(holdSeconds: number): SceneBuild.Action {
    return act("meditateAndYogaPoses", {
      ...Ritual.POSES.tree, side: "right", hands: "overhead", holdSeconds,
      pace: { shift: 0.6, raise: 1.2, lower: 1.2, settle: 0.6 },
    });
  }

  function drill(
    kind: Drill.Kind,
    side: AutoMovieHumanSide,
    { count, reach, hold, back }: { count: number; reach: number; hold: number; back: number },
  ): SceneBuild.Action {
    return act("drillDrill", { kind, side, count, enter: DRILL_EDGE, reach, hold, return: back, release: DRILL_EDGE });
  }

  function tempoOf([down, held, up]: Tempo): Workout.IRepetition["tempo"] {
    return { eccentricDuration: down, bottomPauseDuration: held, concentricDuration: up };
  }
}
