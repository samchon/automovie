import type { IAutoMovieVector3 } from "@automovie/interface";

/** A straight way of a point in the frame of a surface. */
export interface ISurfaceWay {
  /** Its begin, metres. */
  readonly begin: IAutoMovieVector3;
  /** From its begin to its end, metres. */
  readonly step: IAutoMovieVector3;
  /** Metres by which a point of it may be off because it was carried into this frame. */
  readonly error: number;
  /** Metres by which the true place may lie beside the way at any share, 0 on a straight one. */
  readonly beside: number;
  /** Metres of one unit of the carriers, a power of two near the lengths that are compared. */
  readonly unit: number;
}
