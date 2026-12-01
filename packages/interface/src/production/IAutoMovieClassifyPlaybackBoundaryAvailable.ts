import type { IAutoMovieClassifyPlaybackBoundary } from "./IAutoMovieClassifyPlaybackBoundary";

/** Both instants lie on the timeline: their relation and shot clocks. */
export interface IAutoMovieClassifyPlaybackBoundaryAvailable
  extends IAutoMovieClassifyPlaybackBoundary.IEndpoints {
  /** Both instants were classified. */
  readonly success: true;

  /** How the two instants relate across the edit. */
  readonly boundary: "continuous" | "cut" | "discontinuity";
}
