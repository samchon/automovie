import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

/** The lagged base and the offset between its events and the leader's. */
export interface IHumanMeetingLinkedFollow {
  part: IAutoMovieMotionHumanPreparedPart;
  delay: number;
}
