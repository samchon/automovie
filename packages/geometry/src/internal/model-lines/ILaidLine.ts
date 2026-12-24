import type { IAutoMovieVector3 } from "@automovie/interface";

/** A line as it lies. */
export interface ILaidLine {
  /** Length of the tight line, metres. */
  readonly taut: number;

  /** Corners of the drawn line, both ends included. */
  readonly points: readonly IAutoMovieVector3[];

  /** Unit direction in which it leaves its first end. */
  readonly from: IAutoMovieVector3;

  /** Unit direction in which it meets its last one. */
  readonly to: IAutoMovieVector3;
}
