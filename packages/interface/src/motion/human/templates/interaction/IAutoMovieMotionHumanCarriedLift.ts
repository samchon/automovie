import type { IAutoMovieMotionHumanBearing } from "./IAutoMovieMotionHumanBearing";

/**
 * The lift into a carry and the set-down out of it. Give both roles of a named
 * carry (`borne` and `bearing`) the same values.
 *
 * Over the first `lift` seconds the carried body rises from its entry posture
 * into the carry's while the carrier's hands reach their holds. Over the last
 * `setDown` seconds it comes down where the carrier has brought it, and the hands
 * let go.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanCarriedLift {
  /** The two phases' lengths. */
  export interface IParams {
    /**
     * Seconds the lift into the carry takes, at the start, at least 0; none
     * when absent.
     *
     * @minimum 0
     */
    lift?: number;

    /**
     * Seconds the set-down takes, at the end, at least 0; none when absent.
     *
     * @minimum 0
     */
    setDown?: number;

    /**
     * How the set-down ends: on the feet in the carried person's own entry
     * posture, or laid on the floor, as an assisted lowering of a person who
     * faints or falls; on the feet when absent.
     */
    down?: IAutoMovieMotionHumanBearing.ICoupleDown;
  }
}
