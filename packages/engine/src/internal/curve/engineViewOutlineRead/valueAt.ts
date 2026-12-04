import type { IAutoMovieViewOutline } from "@automovie/interface";
import { AutoMovieEngineNaturalSpline } from "../../../geometry/AutoMovieEngineNaturalSpline";
import { AutoMovieEngineViewHermite } from "../../../geometry/AutoMovieEngineViewHermite";

/*
 * Preserve exact pole zeros and the admitted parameter's original polynomial
 * value.
 */
export function valueAt(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  x: number,
): number {
  return station === outline.ends.bottom || station === outline.ends.top
    ? 0
    : outline.hermite === undefined
      ? AutoMovieEngineNaturalSpline.evaluate(outline.spline, x)
      : AutoMovieEngineViewHermite.value(outline.hermite, x);
}
