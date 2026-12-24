import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { IHandPlace } from "../gesture/IHandPlace";

/**
 * A dance as what repeats: some beats with their moves, steps and hand places.
 *
 * Everything is placed by quarters of a beat, counted from the first beat of the
 * routine: 0 is beat one, 4 beat two, 6 the offbeat after it.
 */
export interface IDanceRoutine {
  /** Beats after which it starts again. */
  readonly beats: number;

  /** What the hips, the knees, the trunk, the head and the arms do on the beat. */
  readonly moves: readonly Groove.IMove[];

  /** The footfalls, each foot back in its own place by the end; the feet stay when absent. */
  readonly steps?: readonly IDanceRoutine.IStep[];

  /** The height of a step, a share of the stature. */
  readonly lift?: number;

  /** Where the hands go; they swing with the moves when absent. */
  readonly hands?: readonly IDanceRoutine.IHand[];

  /** Waves that run along an arm. */
  readonly waves?: readonly IDanceRoutine.IWave[];

  /** What taps every beat, up between two of them and down on it; nothing when absent. */
  readonly taps?: readonly IDanceRoutine.ITap[];

  /** The face through the dance; at rest when absent. */
  readonly face?: IAutoMovieExpressionRecipe;
}

/** The parts of an {@link IDanceRoutine}. */
export namespace IDanceRoutine {
  /** A foot set down. */
  export interface IStep {
    /** When it lands. It leaves half a beat before. */
    readonly at: number;
    readonly side: AutoMovieHumanSide;

    /** Shoulder half-widths to its own side of where it stood at the start; 0 is back home. */
    readonly out: number;

    /** Shoulder half-widths ahead of it. */
    readonly ahead?: number;
  }

  /** A hand that is somewhere from one part to another. */
  export interface IHand {
    readonly at: number;
    readonly until: number;
    readonly side: AutoMovieHumanSide;
    readonly place: IHandPlace;

    /** The shape of the fingers; as they were when absent. */
    readonly emblem?: IAutoMovieMotionHumanHandShape.Emblem;
  }

  /** A foot that taps with its toes over a heel that stays, or an index finger over a hand that lies. */
  export interface ITap {
    readonly part: "foot" | "finger";
    readonly side: AutoMovieHumanSide;

    /** Degrees it comes up before each beat. */
    readonly degrees: number;
  }

  /** Added angles that pass from joint to joint, a quarter of a beat apart. */
  export interface IWave {
    /** When the first joint is at its fullest. */
    readonly at: number;

    /** The joints in order, each with its clinical degrees. */
    readonly chain: readonly IAutoMovieMotionHumanPose.Angles[];
  }
}
