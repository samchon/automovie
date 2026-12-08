import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

/**
 * A declared contact link, read only by the cast subjects at its two ends.
 */
export interface IHumanGroupContactLink {
  /** The first end. */
  a: Pick<IAutoMovieMotionHumanPerformance.IGroupContactEndpoint, "subject">;

  /** The second end. */
  b: Pick<IAutoMovieMotionHumanPerformance.IGroupContactEndpoint, "subject">;
}
