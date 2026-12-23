import type { IAutoMovieMotionHumanCrossingGap } from "./IAutoMovieMotionHumanCrossingGap";
import type { IAutoMovieMotionHumanCrossingJump } from "./IAutoMovieMotionHumanCrossingJump";
import type { IAutoMovieMotionHumanCrossingStep } from "./IAutoMovieMotionHumanCrossingStep";
import type { IAutoMovieMotionHumanCrossingVault } from "./IAutoMovieMotionHumanCrossingVault";

/** The parameter types of the Crossing methods. */
/**
 * Crossing a named stage obstruction or the gap between two fixed decks, from a
 * standing or walking entry to a settled exit that the next gait continues.
 *
 * A low step uses `stepOver` with the lead foot, a vault bears on one palm and
 * the opposite foot on the obstacle's top, and the airborne crossings use the
 * ballistic `jump`. The named props own every dimension: their collision shapes
 * and surface affordances are read in the actor's entry frame, and
 * `crossObstacle` refuses a crossing whose displayed body would enter them.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanCrossing {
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
