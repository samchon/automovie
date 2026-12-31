import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayPart } from "../path-laying/IWayPart";
import { fitShortHermite } from "../path-laying/fitShortHermite";
import { sameInput } from "../span-recalling/sameInput";
import type { ICurveKnot } from "./ICurveKnot";
import type { IKeyedCurves } from "./IKeyedCurves";

/** Write the curve that has the given values and rates at its knots, at least two of them. */
export function knotCurve(
  kind: IAutoMovieStagedCurve["kind"],
  knots: readonly ICurveKnot[],
  previous?: IKeyedCurves.IWay,
  fit?: IKeyedCurves.IFit,
): IAutoMovieStagedCurve {
  const width: number = knots[0]!.value.length;
  const old: IKeyedCurves.IWay | undefined = previous?.curve.kind === kind && previous.curve.width === width &&
    !previous.unsupported && previous.tolerance === fit?.tolerance
    ? previous
    : undefined;
  if (old && sameInput(old.knots, knots)) return old.curve;
  let earlier: number = 0;
  let split: Map<number, IWayPart> | undefined;
  const coefficients: Float64Array = new Float64Array(
    4 * width * (knots.length - 1),
  );
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [from, to]: readonly [ICurveKnot, ICurveKnot] = [
      knots[piece]!,
      knots[piece + 1]!,
    ];
    // A fitted span may own several pieces, so its knot index is no longer a piece index.
    if (old && old.curve.times.length === old.knots.length) {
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
    for (let c: number = 0; c < width; ++c) {
      const offset = 4 * (width * piece + c);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        offset,
        to.second - from.second,
        from.value[c]!,
        from.rate[c]!,
        to.value[c]!,
        to.rate[c]!,
      );
      // A reader multiplies the quadratic and cubic terms by two and six for acceleration.
      if (!fit || (!AutoMovieGeometryMath.overflowsBinary64(2 * coefficients[offset + 2]!) &&
        !AutoMovieGeometryMath.overflowsBinary64(6 * coefficients[offset + 3]!))) continue;
      const part = fitShortHermite(
        from.second, to.second, from.value, from.rate, to.value, to.rate, fit.tolerance,
      );
      if (part) (split ??= new Map()).set(piece, part);
      else {
        fit.unsupported(from.second, to.second);
        // Keep the last known pose until the next key, without emitting infinite coefficients.
        for (let axis = 0; axis < width; ++axis)
          coefficients.set([from.value[axis]!, 0, 0, 0], 4 * (width * piece + axis));
      }
      break;
    }
  }
  if (split) {
    const stride = 4 * width;
    let count = knots.length;
    for (const part of split.values()) count += part.times.length - 2;
    const times = new Float64Array(count);
    const joined = new Float64Array((count - 1) * stride);
    times[0] = knots[0]!.second;
    let next = 0;
    for (let piece = 0; piece < knots.length - 1; ++piece) {
      const part = split.get(piece);
      if (part) {
        joined.set(part.coefficients, next * stride);
        for (let i = 1; i < part.times.length; ++i) times[++next] = part.times[i]!;
      } else {
        joined.set(coefficients.subarray(piece * stride, (piece + 1) * stride), next * stride);
        times[++next] = knots[piece + 1]!.second;
      }
    }
    return { kind, width: width as IAutoMovieStagedCurve["width"], times, coefficients: joined };
  }
  return {
    kind,
    width: width as IAutoMovieStagedCurve["width"],
    times: Float64Array.from(knots, ({ second }: ICurveKnot): number => second),
    coefficients,
  };
}
