import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayJoint } from "../way-playing/IWayJoint";
import { MOST_PIECES } from "./MOST_PIECES";
import { boundComposition } from "./boundComposition";
import { fitJointPiece } from "./fitJointPiece";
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
  limits?: Pick<IWayJoint, "speed" | "acceleration">,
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
      components.reduce((sum, c) => {
        const value: number = read(c);
        return sum + value * value;
      }, 0),
    );
    let allowance: number = 0;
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
            ((high - low) * (high - low) / 8) * bend,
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
        allowance = bound / length / AutoMovieGeometryMath.pow(count, 4);
      return count;
    };
    const count: number = parts(from, to);
    if (count + times.length > MOST_PIECES) return count + times.length;
    const write = (first: number, last: number, bound: number): boolean => {
      // A part that is shorter than a step of the clock is none.
      if (begin + last <= begin + first) return true;
      const [low, high] = [at(first), at(last)];
      const [slow, fast] = [first, last].map((second) =>
        cubicRate(progress.coefficients, 4 * pace, second - start),
      );
      const out: Float64Array = new Float64Array(4 * width);
      for (const c of components)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          out, 4 * c, last - first,
          cubicValue(way.coefficients, cubic(c), low), cubicRate(way.coefficients, cubic(c), low) * slow!,
          cubicValue(way.coefficients, cubic(c), high), cubicRate(way.coefficients, cubic(c), high) * fast!,
        );
      const fit = limits === undefined ? null : fitJointPiece(out, last - first, limits);
      if (fit !== null && fit.error + bound > tolerance) {
        // The fourth-derivative bound over this whole span applies to either half.
        const middle: number = first + (last - first) / 2;
        if (begin + middle <= begin + first || begin + middle >= begin + last) return false;
        return write(first, middle, bound / 16) && write(middle, last, bound / 16);
      }
      if (fit === null) {
        times.push(begin + first);
        coefficients.push(...out);
      } else {
        // Adjacent ramp switches can coincide after translation to the staging clock.
        const origin: number = begin + first;
        for (let i: number = 0; i < fit.times.length; ++i) {
          const time: number = origin + fit.times[i]!;
          const next: number = i + 1 < fit.times.length ? origin + fit.times[i + 1]! : begin + last;
          if (time >= next) continue;
          times.push(time);
          for (let j: number = 0; j < 4; ++j) coefficients.push(fit.coefficients[4 * i + j]!);
        }
      }
      end = begin + last;
      error = Math.max(error, bound + (fit?.error ?? 0));
      return times.length <= MOST_PIECES;
    };
    for (let part: number = 0; part < count; ++part) {
      const first: number = from + ((to - from) * part) / count;
      const last: number = part === count - 1 ? to : from + ((to - from) * (part + 1)) / count;
      if (!write(first, last, allowance)) return MOST_PIECES + 1;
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
