import type { IAutoMovieVector3 } from "@automovie/interface";

/** A way that cannot go on, with what stands in it. */
export interface IBlockedRoute {
  /** The place asked for. */
  readonly requested: IAutoMovieVector3;

  /** Where the clear part of the way ends. */
  readonly stop: IAutoMovieVector3;

  /** The nearest point of what blocks it. */
  readonly witness: IAutoMovieVector3;

  readonly reason: string;
}
