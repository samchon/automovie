/** A dissolve or fade with an admitted length in production frames. */
export interface IAutoMovieFilmTimelineSegmentTimedTransition {
  /** Overlap or in-segment fade, respectively. */
  kind: "dissolve" | "fade";

  /** Admitted transition length in production frames. */
  durationFrames: number;
}
