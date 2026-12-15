import type { IAutoMovieMotionHumanHeldWork } from "./IAutoMovieMotionHumanHeldWork";

/** The hand carries the prop to a place before the body. */
export interface IAutoMovieMotionHumanHeldWorkPlaced
  extends IAutoMovieMotionHumanHeldWork.IBase {
  /** Discriminator: a placement. */
  type: "place";

  /** Where the hand carries the prop, in the performer's floor frame. */
  at: IAutoMovieMotionHumanHeldWork.IPlace;

  /** Absent from a placement. */
  take?: never;

  /** Absent from a placement. */
  push?: never;
}
