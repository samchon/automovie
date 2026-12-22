import type {
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineViewOutline";

/**
 * The scalar source shared by lofting, origin placement and inspection: a
 * default natural cubic or explicitly requested C2 quintic knot jets/range, in
 * station or a selected root-distance/angle parameter. A closing part supplies
 * its pole parameter by default and separately requires zero radial knots.
 *
 * This is the input curve, before section admission and coefficient
 * interpolation. A natural cubic can overshoot its knots; an admitted requested
 * range bounds only the scalar on its knot span. A moving world half-space and
 * equality with the final loft between layers are not asserted. A source
 * parameter endpoint may have a nonzero finite value while its station
 * derivatives diverge. Parameter derivatives remain available there; radial
 * zero belongs only to actual part closure.
 */
export namespace AutoMovieGeometryViewOutline {
  /**
   * Prepare copied original knots with finite station, value and authored
   * derivatives. A refused source premise or nonrepresentable interpolation
   * returns its diagnostic.
   */
  export function create(
    outline: IAutoMovieViewPart.IOutline,
    ends: Readonly<IAutoMovieViewOutline.IEnds> | undefined = undefined,
  ): IAutoMovieViewOutline.IResult {
    return implementation.create(outline, ends);
  }

  /**
   * Convert source units without changing the interpolation coordinate or
   * scalar meaning.
   */
  export function scale(
    outline: IAutoMovieViewPart.IOutline,
    stationScale: number,
    valueScale: number,
  ): IAutoMovieViewPart.IOutline {
    return implementation.scale(outline, stationScale, valueScale);
  }
}
