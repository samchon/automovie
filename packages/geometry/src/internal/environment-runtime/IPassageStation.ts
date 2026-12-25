import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place that a passage goes over, both ends included. */
export interface IPassageStation {
  /** Index among the stated places between the ends, or `null` for an end. */
  readonly index: number | null;

  /** Middle of the way there, metres. */
  readonly position: IAutoMovieVector3;

  /** Clear width there, metres. */
  readonly width: number;

  /** Level way along the passage about this place, metres. */
  readonly landing: number;

  /** Radius of the middle of the way where it turns, metres; a corner when absent. */
  readonly radius?: number;
}
