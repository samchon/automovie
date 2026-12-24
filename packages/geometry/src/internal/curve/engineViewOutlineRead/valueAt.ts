
import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import { value as valueViewHermite } from "../engineViewHermite/value";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

/**
 * Read the polynomial value at an admitted parameter, keeping exact pole zeros.
 */
export function valueAt(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  x: number,
): number {
  return station === outline.ends.bottom || station === outline.ends.top
    ? 0
    : outline.hermite === undefined
      ? AutoMovieGeometryNaturalSpline.evaluate(outline.spline, x)
      : valueViewHermite(outline.hermite, x);
}
