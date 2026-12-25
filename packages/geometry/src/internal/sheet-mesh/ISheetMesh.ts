import type { IAutoMovieVector3 } from "@automovie/interface";

/** Triangulation of a convex sheet in its middle plane. */
export interface ISheetMesh {
  /** Points as `x` along the first thread and `z` across it, with `y` equal to 0. */
  readonly points: readonly IAutoMovieVector3[];

  /** Three point indices per triangle. */
  readonly triangles: Uint32Array;
}
