import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** The moment at a share of the time between two others. */
export interface IAutoMovieInstantBetween {
  /** The variant. */
  readonly type: "between";

  /** Share 0. */
  readonly from: IAutoMovieInstantReference;

  /** Share 1. */
  readonly to: IAutoMovieInstantReference;

  /**
   * Share of the time from `from` to `to`.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly share: number;
}
