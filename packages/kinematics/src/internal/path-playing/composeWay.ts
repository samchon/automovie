import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayJoint } from "../way-playing/IWayJoint";
import { MOST_PIECES } from "./MOST_PIECES";
import { boundComposition } from "./boundComposition";
import { fitJointPiece } from "./fitJointPiece";
import { fitLongCubic } from "./fitLongCubic";
import { leastLength } from "./leastLength";
import { listWaySpans } from "./listWaySpans";
import { terminalOfWay } from "./terminalOfWay";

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
  let incoming: Float64Array | undefined;
  let incomingLength = 0;
  const spans = listWaySpans(way, progress);
  // Compare adjacent extensions only when every switch survives and
  // both sides are actual cubics, including at the next clock boundary.
  const translate = begin !== 0 && limits === undefined && way.kind !== "attitude" &&
    spans.every(({ from, to, pace, piece }) =>
      begin + from < begin + to &&
      ((progress.coefficients[4 * pace + 2] === 0 && progress.coefficients[4 * pace + 3] === 0) ||
        components.every((c) => {
          const offset = 4 * (piece * width + c);
          return way.coefficients[offset + 2] === 0 && way.coefficients[offset + 3] === 0;
        })));
  for (const { pace, piece, from, to } of spans) {
    const [start, base] = [progress.times[pace]!, way.times[piece]!];
    const at = (second: number): number => cubicValue(progress.coefficients, 4 * pace, second - start) -
      base;
    const cubic = (c: number): number => 4 * (width * piece + c);
    const size = (read: (c: number) => number): number =>
      AutoMovieGeometryMath.norm(components.map(read));
    let allowance: number = 0;
    let minimumLength: number = 1;
    const parts = (first: number, last: number): number => {
      // An affine clock gives the exact cubic. Only a quaternion still
      // needs a lower bound on its length before normalisation.
      if (way.kind !== "attitude" && progress.coefficients[4 * pace + 2] === 0 &&
        progress.coefficients[4 * pace + 3] === 0) return 1;
      const speed = cubicRange(
        progress.coefficients,
        4 * pace,
        first - start,
        last - start,
        1,
      );
      // A turn inside a single piece can reach a greater bend than either endpoint.
      const range: ReturnType<typeof cubicRange> | null = speed.least < 0 && speed.greatest > 0
        ? cubicRange(
            progress.coefficients,
            4 * pace,
            first - start,
            last - start,
          )
        : null;
      const low: number = range ? range.least - base : at(first);
      const high: number = range ? range.greatest - base : at(last);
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
            bend * (high - low) * (high - low) / 8,
          );
      minimumLength = length;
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
    const required: number = parts(from, to);
    const count = required >= 1 ? required : Infinity;
    if (count + times.length > MOST_PIECES) return count + times.length;
    const write = (first: number, last: number, bound: number): boolean => {
      // Write the change in progress as t P(t) from the start of this part. For a way
      // q in this local progress the composition is q0 + q1 p1 t + t² R(t). The Hermite
      // cubic needs only the tangent of R at the end. This avoids subtracting absolute
      // positions and dividing the rounding error by the square of a short duration.
      const h: number = last - first;
      const low: number = at(first);
      const p1: number = cubicRate(
        progress.coefficients,
        4 * pace,
        first - start,
      );
      const p2: number = cubicAcceleration(progress.coefficients, 4 * pace, first - start) /
        2;
      const p3: number = progress.coefficients[4 * pace + 3]!;
      const p: number = p1 + h * (p2 + h * p3);
      const slope: number = p2 + 2 * h * p3;
      const out: Float64Array = new Float64Array(4 * width);
      const extended = h > 1 && 1 / h / h / h < Number.MIN_VALUE / Number.EPSILON;
      const unit = extended ? new Float64Array(out.length) : null;
      const elapsed: number = progress.times[pace + 1]! - start;
      for (const c of components) {
        const offset: number = cubic(c);
        out[4 * c] = cubicValue(way.coefficients, offset, low);
        if (unit) unit[4 * c] = out[4 * c]!;
        // A constant clock gives one value, independent of every derivative of the way.
        if (p1 === 0 && p2 === 0 && p3 === 0) continue;
        const q1: number = cubicRate(way.coefficients, offset, low);
        const q2: number = cubicAcceleration(way.coefficients, offset, low) / 2;
        const q3: number = way.coefficients[offset + 3]!;
        if (unit) {
          const high = at(last);
          const endRate = cubicRate(progress.coefficients, 4 * pace, last - start);
          AutoMovieGeometryCubicPieceOperations.writeCubicPiece(unit, 4 * c, 1,
            out[4 * c]!, q1 * (p1 * h), cubicValue(way.coefficients, offset, high),
            cubicRate(way.coefficients, offset, high) * (endRate * h));
        }
        if (p2 === 0 && p3 === 0) {
          // An affine clock only changes the units. Scale the distance first so that
          // travelling one whole way divides its length directly by its duration.
          const distance = q1 * (p1 * elapsed);
          out[4 * c + 1] = distance === 0 || AutoMovieGeometryMath.overflowsBinary64(distance)
            ? q1 * p1
            : distance / elapsed;
          out[4 * c + 2] = q2 * p1 * p1;
          out[4 * c + 3] = q3 * p1 * p1 * p1;
          continue;
        }
        if (q2 === 0 && q3 === 0) {
          out[4 * c + 1] = q1 * p1;
          out[4 * c + 2] = q1 * p2;
          out[4 * c + 3] = q1 * p3;
          continue;
        }
        const r: number = q1 * (p2 + h * p3) + (q2 + h * p * q3) * p * p;
        const rate: number = q1 * p3 +
          p * (2 * q2 * slope +
          q3 * p * (p +
          3 * h * slope));
        out[4 * c + 1] = q1 * p1;
        out[4 * c + 2] = r - h * rate;
        out[4 * c + 3] = rate;
      }
      // Translating the clock can round a knot or even erase a whole span.
      // Bound the resulting change in value over both the stated and stored durations.
      const stored = begin + last - (begin + first);
      const drift = Math.max(
        Math.abs(begin + first - begin - first),
        Math.abs(begin + last - begin - last),
        Math.abs(stored - h),
      );
      let loss = 0;
      if (unit) {
        // Compare coefficients on a unit clock. A subnormal third term can
        // still contribute a whole turn or a whole step at the far end.
        const residual = size((c) => {
          const i = 4 * c;
          return Math.abs(out[i + 1]! * h - unit[i + 1]!) +
            Math.abs(out[i + 2]! * h * h - unit[i + 2]!) +
            Math.abs(out[i + 3]! * h * h * h - unit[i + 3]!);
        }) / minimumLength;
        if (bound + residual <= tolerance) bound += residual;
        else {
          if (drift !== 0 || limits) return false;
          const actual = fitLongCubic(unit, begin + first, h,
            (tolerance - bound) * minimumLength, times, coefficients);
          if (bound + actual / minimumLength <= tolerance) {
            end = begin + last;
            incoming = undefined;
            error = Math.max(error, bound + actual / minimumLength);
            return true;
          }
          return false;
        }
      }
      // Where composition itself is cubic, write it at the stored clock origin.
      // Only the strip between the true and rounded switch can play the wrong
      // polynomial. Compare the two extensions there in a common local clock.
      if (translate && drift > 0) {
        const shift = begin + first - begin - first;
        const tail = begin + last - begin - last;
        if (shift !== 0 && incoming) {
          const delta = new Float64Array(4);
          loss = size((c) => {
            AutoMovieGeometryCubicPieceOperations.restartCubicPiece(delta, 0, incoming!, 4 * c, incomingLength);
            for (let j = 0; j < 4; ++j) delta[j] = delta[j]! - out[4 * c + j]!;
            const gap = cubicRange(delta, 0, Math.min(0, shift), Math.max(0, shift));
            return Math.max(-gap.least, gap.greatest);
          });
        }
        if ((tail !== 0 && last === progress.times.at(-1)) || (shift !== 0 && !incoming))
          loss = Math.max(loss, Math.max(Math.abs(tail), incoming ? 0 : Math.abs(shift)) * size((c) => {
            const rate = cubicRange(out, 4 * c, Math.min(0, shift), Math.max(h, h + tail), 1);
            return Math.max(-rate.least, rate.greatest);
          }));
        if (AutoMovieGeometryMath.overflowsBinary64(loss) || loss + bound > tolerance) return false;
        if (shift !== 0)
          for (const c of components)
            AutoMovieGeometryCubicPieceOperations.restartCubicPiece(out, 4 * c, out, 4 * c, shift);
      } else if (drift > 0) {
        loss = drift * size((c) => {
          const range = cubicRange(out, 4 * c, 0, Math.max(stored, h), 1);
          return Math.max(-range.least, range.greatest);
        }) / minimumLength;
        if (loss + bound <= tolerance) {
          if (stored <= 0) {
            error = Math.max(error, loss + bound);
            return true;
          }
        } else return false;
      }
      // Even an exact composition can require unrepresentable coefficients.
      // Conversion to seconds may overflow on a very short clock.
      if (out.some(AutoMovieGeometryMath.overflowsBinary64)) return false;
      incoming = translate ? out : undefined;
      incomingLength = last - (begin + first - begin);
      const fit = limits === undefined
        ? null
        : fitJointPiece(out, last - first, limits);
      if (fit !== null && fit.error + bound + loss > tolerance) {
        // The fourth-derivative bound over this whole span applies to either half.
        const middle: number = first + (last - first) / 2;
        if (begin + middle <= begin + first || begin + middle >= begin + last)
          return false;
        return write(first, middle, bound / 16) &&
          write(middle, last, bound / 16);
      }
      if (fit === null) {
        times.push(begin + first);
        coefficients.push(...out);
      } else {
        // Adjacent ramp switches can coincide after translation to the staging clock.
        const origin: number = begin + first;
        for (let i: number = 0; i < fit.times.length; ++i) {
          const time: number = origin + fit.times[i]!;
          const next: number = i + 1 < fit.times.length
            ? origin + fit.times[i + 1]!
            : begin + last;
          if (time >= next) continue;
          times.push(time);
          for (let j: number = 0; j < 4; ++j)
            coefficients.push(fit.coefficients[4 * i + j]!);
        }
      }
      end = begin + last;
      error = Math.max(error, bound + loss + (fit?.error ?? 0));
      return times.length <= MOST_PIECES;
    };
    for (let part: number = 0; part < count; ++part) {
      const first: number = from + ((to - from) * part) / count;
      const last: number = part === count - 1
        ? to
        : from + ((to - from) * (part + 1)) / count;
      if (first < last && write(first, last, allowance)) continue;
      return MOST_PIECES + 1;
    }
  }
  if (!times.length) return Infinity;
  times.push(end);
  const terminal = terminalOfWay(way, progress);
  return {
    curve: {
      kind: way.kind,
      width,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
      ...(terminal && { terminal }),
    },
    error,
  };
}
