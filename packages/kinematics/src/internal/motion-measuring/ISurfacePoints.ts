import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A surface as balls around points: it is the hull of them, or what the points and lines
 * between them span.
 */
export interface ISurfacePoints {
  /** Its points in the frame that is asked, metres. */
  readonly points: readonly IAutoMovieVector3[];

  /** Radius around them, metres. */
  readonly radius: number;

  /** Whether it is one plane with an outline, whose corners are the points in order. */
  readonly flat: boolean;
}
