import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** A rounded point of the body in the plane that it rolls in. */
export interface IRollPoint {
  readonly part: Reader.IContact["part"];

  /** Its height over the root at the start is `-cosine`, and `sine` is its place along the way. */
  readonly cosine: number;
  readonly sine: number;
  readonly radius: number;
}
