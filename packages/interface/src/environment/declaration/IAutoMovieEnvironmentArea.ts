import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** A named area of a plan. */
export interface IAutoMovieEnvironmentArea {
  /** Id, unique among its neighbours. */
  id: string;

  /** The area. */
  outline: IAutoMovieEnvironmentOutline;

  /** Optional region path naming this area's spatial volume. */
  readonly region?: readonly [string, ...string[]];
}
