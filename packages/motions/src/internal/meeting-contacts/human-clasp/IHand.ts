import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One partner's hand in the clasp.
 */
export interface IHand extends IAutoMovieMotionHumanMeeting.IClaspHand {
  /** The open digit angles used for both the turn fit and finger closure. */
  offered: IAutoMovieMotionHumanPosture["joints"];
}
