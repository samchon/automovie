import type { AutoMovieVector3Tuple } from "@automovie/interface";

import * as implementation from "../../internal/loft/engineContourSlit64";
import type { IAutoMovieContourSlit64 } from "../curve/IAutoMovieContourSlit64";

/** Continuous closest-segment slit construction for declared contour walks. */
export namespace AutoMovieGeometryContourSlit64 {
  /** Open oriented loops along one closest continuous segment-to-segment slit. */
  export function join(
    a: AutoMovieVector3Tuple[],
    b: AutoMovieVector3Tuple[],
    inserted: (
      p: AutoMovieVector3Tuple,
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      t: number,
    ) => void,
  ): AutoMovieVector3Tuple[] {
    return implementation.join(a, b, inserted);
  }

  /** Projects onto a finite segment; a zero-length segment remains its endpoint. */
  export function closest(
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): IAutoMovieContourSlit64.IClosestResult {
    return implementation.closest(p, a, b);
  }
}
