import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";

/** One service run as the clash test reads it. */
export interface IServiceRun {
  /** Centre line in world metres, at least two points. */
  route: readonly IAutoMovieVector3[];

  /** The solid of each stretch, in route order. */
  spans: readonly ISurfaceGapBody[];

  /** Its section at each route point: a ball for a round run, a flat outline for another. */
  joints: readonly ISurfaceGapBody[];

  /** Each route point by itself. */
  places: readonly ISurfaceGapBody[];

  /** The box of each stretch, in route order. */
  boxes: readonly IAutoMoviePropBox[];

  /** Nodes that own the ports of its first and last point, when known. */
  ends: readonly [string | undefined, string | undefined];
}
