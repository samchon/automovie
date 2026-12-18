import type { IAutoMovieMotionHumanSeated } from "../templates/locomotion/IAutoMovieMotionHumanSeated";

/**
 * A described seat that bears the seat bones.
 *
 * A foot that cannot keep its place while the body sits goes to the rest the
 * seat declares for it, or hangs when there is none.
 */
export interface IAutoMovieMotionHumanBaseSupportSeat {
  /** The variant's tag. */
  type: "seat";

  /** The sitting surface, followed with its carrier when it names one. */
  seat: IAutoMovieMotionHumanSeated.ISeat;
}
