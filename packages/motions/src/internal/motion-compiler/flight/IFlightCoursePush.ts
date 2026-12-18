import type { IAutoMovieVector3 } from "@automovie/interface";

/** The launch a course gives a two-foot push. */
export interface IFlightCoursePush {
  /** The root's velocity as the feet leave, world m/s. */
  readonly velocity: IAutoMovieVector3;

  /** The level distance the push covers before release, metres. */
  readonly ahead: number;

  /** How far the heel rise lifts the root at release, metres. */
  readonly raised: number;
}
