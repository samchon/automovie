import type { IAutoMovieMotionHumanCrossingGap } from "./IAutoMovieMotionHumanCrossingGap";
import type { IAutoMovieMotionHumanCrossingJump } from "./IAutoMovieMotionHumanCrossingJump";
import type { IAutoMovieMotionHumanCrossingStep } from "./IAutoMovieMotionHumanCrossingStep";
import type { IAutoMovieMotionHumanCrossingVault } from "./IAutoMovieMotionHumanCrossingVault";

/** The parameter types of the Crossing methods. */
/**
 * Crossing a named stage obstruction or the gap between two fixed decks, from a
 * standing or walking entry to a settled exit that the next gait continues.
 * Register `HumanTraversal.crossObstacle` to use it.
 *
 * A low step uses `stepOver` with the lead foot, a vault bears on one palm and
 * the opposite foot on the obstacle's top, and the airborne crossings use the
 * ballistic `jump`. The named props own every dimension: their collision shapes
 * and surface affordances are read in the actor's entry frame, and
 * `crossObstacle` refuses a crossing whose displayed body would enter them.
 */
export namespace IAutoMovieMotionHumanCrossing {
  /**
   * The apex of a crossing flight: the height of the flight above take-off,
   * metres; positive. It is the jump's own `apex`.
   */
  export type ApexMetres = number;

  /** A level top surface of a placed prop. */
  export interface ISurface {
    /** Subject of the fixed support prop. */
    prop: string;

    /** Id of its `surface` affordance, level and square to the path. */
    point: string;
  }

  /** Parameters: one of the four crossing paths. */
  export type IParams =
    | IAutoMovieMotionHumanCrossingStep
    | IAutoMovieMotionHumanCrossingVault
    | IAutoMovieMotionHumanCrossingJump
    | IAutoMovieMotionHumanCrossingGap;
}
