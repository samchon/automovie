import type { IAutoMovieHeightRule } from "@automovie/interface";

/** The plan points of a ground mesh, each kept once. */
export interface IGroundWeld {
  /** Their places, by index. */
  readonly points: readonly IAutoMovieHeightRule.IBedCorner[];

  /** The index of a place; places within the clip distance share one. */
  readonly index: (point: IAutoMovieHeightRule.IBedCorner) => number;
}
