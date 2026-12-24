import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";

import type { IComfortPart } from "./IComfortPart";
import { monomialControls } from "./monomialControls";

/**
 * Seven control values of the comfort of one coordinate over a span in which one square
 * holds, and which one that is.
 *
 * @param cubic The coordinate from the begin of the span on, in its own unit.
 */
export function comfortControls(
  parts: readonly IComfortPart[],
  cubic: Float64Array,
  seconds: number,
): { readonly part: IComfortPart; readonly controls: readonly number[] } {
  const inside: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
    cubic,
    0,
    seconds / 2,
  );
  const part: IComfortPart = parts.find(({ most }) => inside <= most)!;
  const { origin, value, slope, bend } = part;
  const x: readonly number[] = monomialControls(cubic, seconds).map(
    (one) => one - origin,
  );
  const { addS, elevateScalar, product } = AutoMovieGeometryBernsteinAlgebra64;
  const square: readonly number[] = product(x, x).map((one) => bend * one);
  return {
    part,
    controls: addS(
      square,
      elevateScalar(
        x.map((one) => value + slope * one),
        6,
      ),
    ),
  };
}
