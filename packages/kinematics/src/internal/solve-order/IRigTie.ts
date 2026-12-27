import type { IAutoMovieResolvedReads } from "@automovie/interface";

/** Coordinates of one rig that cannot be solved apart. */
export interface IRigTie extends Pick<
  IAutoMovieResolvedReads.ITie,
  "by" | "moves"
> {
  /** Reads of the law before constants are taken out. */
  readonly reads: readonly number[];

  /** Their numbers among all unknowns, as `numberUnknowns` counts them. */
  readonly unknowns: readonly number[];
}
