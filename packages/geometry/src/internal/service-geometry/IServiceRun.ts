import type { IAutoMoviePropBox, IAutoMovieVector3 } from "@automovie/interface";

/** One service run as the clash test reads it. */
export interface IServiceRun {
  /** Centre line in world metres, at least two points. */
  route: readonly IAutoMovieVector3[];

  /** Outer radius in metres. */
  radius: number;

  /** The padded box of each span, in route order. */
  boxes: readonly IAutoMoviePropBox[];

  /** Nodes that own the ports of its first and last point, when known. */
  ends: readonly [string | undefined, string | undefined];
}
