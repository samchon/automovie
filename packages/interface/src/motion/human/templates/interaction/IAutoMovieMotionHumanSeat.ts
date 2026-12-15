import type { IAutoMovieMotionHumanKneel } from "../locomotion/IAutoMovieMotionHumanKneel";

/**
 * The seated postures and their transitions: sitting down, rising and kneeling.
 */

/** The parameter types of the Seat methods. */
export namespace IAutoMovieMotionHumanSeat {
  /**
   * The kind, hold and rise that a named kneel fixes: the `kind`, `hold` and
   * `rise` of `kneel`. Spread into `kneel`'s parameters; the named kneels are
   * its data, and `AutoMovieMotionHumanStandingTransitions.takeAKnee`,
   * `kneelBriefly` and `kneelSit` read them.
   */
  export type IKneelPreset = Pick<
    IAutoMovieMotionHumanKneel.IParams,
    "kind" | "hold" | "rise"
  >;
}
