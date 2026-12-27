import type { IAutoMovieResolvedPart } from "@automovie/interface";

/** Where the start of a second comes from. */
export interface IHeldSource {
  /** The solved second whose difference from the movement below goes on. */
  readonly from: number;

  /** What the holds between both seconds read of what may move. */
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}
