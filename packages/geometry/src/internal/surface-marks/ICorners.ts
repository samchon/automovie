import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISpan } from "./ISpan";

/** Corners of a surface that are found by their place. */
export interface ICorners {
  /** Edge of the cells into which they are sorted, metres. It is positive. */
  readonly edge: number;

  /** Hand over every corner that lies in a box or within a distance of it. */
  readonly within: (
    span: ISpan,
    reach: number,
    take: (corner: number, point: IAutoMovieVector3) => void,
  ) => void;
}
