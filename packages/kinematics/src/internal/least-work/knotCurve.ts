import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";
import type { ICurveKnot } from "./ICurveKnot";
import type { IKeyedCurves } from "./IKeyedCurves";

/** Write the curve that has the given values and rates at its knots, at least two of them. */
export function knotCurve(
  kind: IAutoMovieStagedCurve["kind"],
  knots: readonly ICurveKnot[],
  previous?: IKeyedCurves.IWay,
): IAutoMovieStagedCurve {
  const width: number = knots[0]!.value.length;
  const old: IKeyedCurves.IWay | undefined = previous?.curve.kind === kind && previous.curve.width === width
    ? previous
    : undefined;
  if (old && sameInput(old.knots, knots)) return old.curve;
  let earlier: number = 0;
  const coefficients: Float64Array = new Float64Array(
    4 * width * (knots.length - 1),
  );
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [from, to]: readonly [ICurveKnot, ICurveKnot] = [
      knots[piece]!,
      knots[piece + 1]!,
    ];
    if (old) {
      while (
        earlier < old.knots.length &&
        old.knots[earlier]!.second < from.second
      )
        ++earlier;
      if (
        sameInput(old.knots[earlier], from) &&
        sameInput(old.knots[earlier + 1], to)
      ) {
        const stride: number = 4 * width;
        coefficients.set(
          old.curve.coefficients.subarray(
            stride * earlier,
            stride * (earlier + 1),
          ),
          stride * piece,
        );
        continue;
      }
    }
    for (let c: number = 0; c < width; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * (width * piece + c),
        to.second - from.second,
        from.value[c]!,
        from.rate[c]!,
        to.value[c]!,
        to.rate[c]!,
      );
  }
  return {
    kind,
    width: width as IAutoMovieStagedCurve["width"],
    times: Float64Array.from(knots, ({ second }: ICurveKnot): number => second),
    coefficients,
  };
}
