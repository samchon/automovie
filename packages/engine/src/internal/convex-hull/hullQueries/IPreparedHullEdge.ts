import type { IAutoMovieVector3 } from "@automovie/interface";

/** One hull edge with its prepared nearest-point reader. */
export interface IPreparedHullEdge {
  /** The edge's first corner. */
  start: IAutoMovieVector3;

  /** The edge's second corner. */
  end: IAutoMovieVector3;

  /** Read the edge point nearest a point on the XZ plane. */
  closest: (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3;
}
