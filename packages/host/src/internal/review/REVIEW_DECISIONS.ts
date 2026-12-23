import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import type { IReviewDecision } from "./IReviewDecision";

/** Every decision a reviewer records, with its effect. */
export const REVIEW_DECISIONS: Readonly<
  Record<IAutoMovieHostReviewObservation.Decision, IReviewDecision>
> = {
  accepted: { passes: true },
  "needs-repair": { passes: false },
};
