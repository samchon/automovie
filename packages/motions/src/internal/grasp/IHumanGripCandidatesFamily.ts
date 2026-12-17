import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import type { IHumanGripCandidatesClosed } from "./IHumanGripCandidatesClosed";

/** The family a search ranks. */
export interface IHumanGripCandidatesFamily {
  /** Turns about the wrapped axis, degrees, the untilted first. */
  turns: readonly number[];
  /** Tilts about the approach, degrees, the untilted first: the declared end's. */
  tilts: readonly number[];
  /**
   * A straight bar's other end's tilts, degrees, searched only where none of
   * `tilts` is admitted; none for any other part.
   */
  other: readonly number[];
  /** Test closure without constructing the grip line in wrist space. */
  accepts(wrist: IAutoMovieMotionHumanHand.IWrist): boolean;
  /** Keep the digit result of the same screen for the receiving hand. */
  admitted(
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanGrip.ICloseResult | null;
  /**
   * The hand closed at a candidate's wrist, or `null` where it ends inside
   * the object.
   */
  closed(
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): IHumanGripCandidatesClosed | null;
}
