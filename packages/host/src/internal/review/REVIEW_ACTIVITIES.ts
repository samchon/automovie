import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import type { IReviewActivity } from "./IReviewActivity";

/** Every way of observing a film, with what it covers. */
export const REVIEW_ACTIVITIES: Readonly<
  Record<IAutoMovieHostReviewObservation.Activity, IReviewActivity>
> = {
  still: { span: "frame" },
  playback: { span: "interval" },
  listening: { span: "interval" },
};
