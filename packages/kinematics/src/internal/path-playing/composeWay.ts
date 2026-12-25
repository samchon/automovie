import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { MOST_PIECES } from "./MOST_PIECES";
import { boundComposition } from "./boundComposition";
import { leastLength } from "./leastLength";
import { listWaySpans } from "./listWaySpans";

/**
 * Write a curve over a progress as cubics of the seconds, with its value and rate at each
 * knot of either and as many even parts between them as the tolerance needs.
 *
 * @param tolerance Greatest error, of an attitude as the sine of half of its angle.
 * @returns The curve and its greatest error, or the number of pieces when that is more
 *   than {@link MOST_PIECES}.
 */
export function composeWay(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
  begin: number,
  tolerance: number,
): { readonly curve: IAutoMovieStagedCurve; readonly error: number } | number {
  const { width } = way;
  const components: readonly number[] = Array.from(
    { length: width },
    (_, c) => c,
  );
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const times: number[] = [];
  const coefficients: number[] = [];
  let error: number = 0;
  let end: number = begin;
  for (const { pace, piece, from, to } of listWaySpans(way, progress)) {
    const [start, base] = [progress.times[pace]!, way.times[piece]!];
    const at = (second: number): number => cubicValue(progress.coefficients, 4 * pace, second - start) -
      base;
    const cubic = (c: number): number => 4 * (width * piece + c);
    const size = (read: (c: number) => number): number => Math.sqrt(
      components.reduce((sum, c) => sum + read(c) ** 2, 0),
    );
    const parts = (first: number, last: number): number => {
      const [low, high] = [at(first), at(last)];
      const speed = cubicRange(
        progress.coefficients,
        4 * pace,
        first - start,
        last - start,
        1,
      );
      const turning: number = Math.max(
        ...[first, last].map((second) => Math.abs(cubicAcceleration(progress.coefficients, 4 * pace, second - start))),
      );
      const span: number = Math.max(
        Math.abs(speed.least),
        Math.abs(speed.greatest),
      );
      const bend: number = Math.max(
        ...[low, high].map((s) => size((c) => cubicAcceleration(way.coefficients, cubic(c), s))),
      );
      const bound: number = boundComposition(
        last - first,
        [bend, size((c) => 6 * way.coefficients[cubic(c) + 3]!)],
        [span, turning, Math.abs(6 * progress.coefficients[4 * pace + 3]!)],
      );
      // An attitude is brought to unit length, which makes the error of a short one greater.
      const length: number = way.kind !== "attitude"
        ? 1
        : leastLength(
            components.map((c) => cubicValue(way.coefficients, cubic(c), low)),
            components.map((c) => cubicValue(way.coefficients, cubic(c), high)),
            ((high - low) ** 2 / 8) * bend,
          );
      const count: number = length <= 0
        ? Infinity
        : Math.max(
            1,
            Math.ceil(
              AutoMovieGeometryMath.pow(bound / length / tolerance, 0.25),
            ),
          );
      if (count <= MOST_PIECES)
        error =
          Math.max(error, bound / length / AutoMovieGeometryMath.pow(count, 4));
      return count;
    };
    const count: number = parts(from, to);
    if (count + times.length > MOST_PIECES) return count + times.length;
    for (let part: number = 0; part < count; ++part) {
      const [first, last] = [
        from + ((to - from) * part) / count,
        part === count - 1 ? to : from + ((to - from) * (part + 1)) / count,
      ];
      // A part that is shorter than a step of the clock is none.
      if (begin + last <= begin + first) continue;
      const [low, high] = [at(first), at(last)];
      const [slow, fast] = [first, last].map((second) =>
        cubicRate(progress.coefficients, 4 * pace, second - start),
      );
      times.push(begin + first);
      end = begin + last;
      const out: Float64Array = new Float64Array(4 * width);
      for (const c of components)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          out, 4 * c, last - first,
          cubicValue(way.coefficients, cubic(c), low), cubicRate(way.coefficients, cubic(c), low) * slow!,
          cubicValue(way.coefficients, cubic(c), high), cubicRate(way.coefficients, cubic(c), high) * fast!,
        );
      coefficients.push(...out);
    }
  }
  times.push(end);
  return {
    curve: {
      kind: way.kind,
      width,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    error,
  };
}
