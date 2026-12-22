import type { IAutoMovieVector3 } from "@automovie/interface";

/** The root's reference at one instant. */
export interface IGaitRoot {
  /** Metres, in the plan's frame. */
  position: IAutoMovieVector3;

  /** Degrees about +Y from +Z, unwrapped from the entry's. */
  heading: number;
}
