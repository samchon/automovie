import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanClimbStairsFlight } from "./IAutoMovieMotionHumanClimbStairsFlight";

/**
 * Climbing a flight of stairs up or down from standing before its first nosing,
 * step over step (one foot per tread) or step by step (both feet on each
 * tread), ending with both feet on the last tread.
 *
 * The flight lies ahead along the heading: its first nosing `start` metres
 * ahead of the toes, `count` treads of `riser` and `tread` metres, rising for
 * `up` and falling below the floor for `down`. The goals are footprints: each
 * foot lands with the middle of its sole on the middle of its tread, at its
 * standing lateral place. A sole too long to keep `steps.edge` from both edges
 * hangs its heel over the nosing ascending and its toes over the next one
 * descending, as a long foot stands on a short tread, and on the landing stands
 * `steps.edge` past the last nosing. Keep the measured swinging sole above
 * the flight and at least `steps.clearance` above every edge it crosses.
 * Check the ascending toe and descending heel against the risers.
 *
 * The body's mass is carried from one bearing sole to the next like a walker's,
 * and the whole-body solve finds the legs within their reach and joint limits.
 * Do not infer a trunk angle from the direction.
 *
 * Emit `toeOff<n>` and `treadContact<n>` for each step, numbered from 1.
 * Arrival is the last foot's contact. Both feet stay on the landing through
 * the separate settling interval.
 *
 * An optional `rail` names the bracing hand and a `bar` affordance of the fixed
 * stair prop named in `on`: the hand closes on the bar as
 * the climb starts, slides along its axis abreast of the pelvis while it bears,
 * and lets go before the final stance. A bar the displayed grip misses is
 * refused. A following walk on the landing turns there.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanClimbStairs {
  /** Parameters. */
  export interface IParams
    extends IAutoMovieMotionHumanClimbStairsFlight.IStairs {
    /** Timing and sole margins. Refuse a climb without these inputs or a sourced law. */
    steps?: ISteps;

    /** One foot per tread, or both feet on each; `stepOverStep` when absent. */
    pattern?: "stepOverStep" | "stepByStep";

    /** The foot that steps first; `right` when absent. */
    lead?: "left" | "right";

    /**
     * The prop the flight belongs to, its subject id, so a foot on a tread
     * bears on it; a prop that moves, such as an escalator's inclined steps,
     * carries the climb planned where it stood at the start. The fixed floor
     * frame when absent.
     */
    on?: string;

    /**
     * The bar a hand bears on during the climb; requires the stair prop in
     * `on`. No rail when absent.
     */
    rail?: IRail;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** One stair gait, including the final step that brings both feet together. */
  export interface ISteps {
    /** Positive seconds per step, including double support. */
    period: number;
    /** Fraction of a period spent in swing, strictly between zero and one. */
    swing: number;
    /** Positive seconds to hold both feet on the landing after arrival. */
    settle: number;
    /** Positive vertical clearance in metres over each crossed nosing. */
    clearance: number;
    /** Nonnegative horizontal sole setback in metres at placement. */
    edge: number;
  }

  /** A hand on a named bar of the flight. */
  export interface IRail {
    /** The performer's hand that braces on the rail. */
    hand: AutoMovieHumanSide;

    /** Id of the `bar` affordance on the fixed stair prop. */
    point: string;
  }
}
