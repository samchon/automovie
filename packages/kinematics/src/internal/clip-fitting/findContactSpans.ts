import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieClipContactFound,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipRate } from "./measureClipRate";

/**
 * The spans in which a point is near what bears it and slow against it.
 *
 * Both are needed: a point that hovers is slow, and one that slides is near. An edge
 * between two samples is found by halving, on the recording itself where its keys state
 * their rates and else on the cubics between the samples, until it is known to `time`.
 * Spans that are parted by no more than the stated gap are one, and shorter ones than the
 * stated least do not count.
 *
 * @reference [Motion-Matching](https://github.com/orangeduck/Motion-Matching): contact detection by speed below a threshold.
 * @reference [Momentum](https://github.com/facebookresearch/momentum): support contact detection by distance to a plane.
 * @reference [Boost.Math](https://github.com/boostorg/math/blob/boost-1.88.0/include/boost/math/tools/roots.hpp): bisection ends when its midpoint is an endpoint.
 * @param seen The point seen from its support at each sample, `+Y` along the normal.
 * @param read The same at any second, for a recording whose keys state their rates. Its
 *   speed is then read beside each second. Else it is `null`, and the speed comes from
 *   the samples, because between two linear keys it is only their mean.
 * @param undecided Report each pair of seconds that cannot be separated to the requested precision.
 */
export function findContactSpans(
  { speed, distance, gap, least }: IAutoMovieClipContactFound,
  frames: readonly IClipFrame[],
  seen: readonly Float64Array[],
  time: number,
  read: ((second: number) => Float64Array) | null,
  undecided: (before: number, after: number) => void,
): readonly IAutoMovieMotionInterval[] {
  const speedSq: number = speed * speed;
  function close(height: number): boolean {
    return Math.abs(height) <= distance;
  }
  function slowComponents(vx: number, vy: number, vz: number): boolean {
    return (
      Math.abs(vx) <= speed &&
      Math.abs(vy) <= speed &&
      Math.abs(vz) <= speed &&
      vx * vx + vy * vy + vz * vz <= speedSq
    );
  }
  function slow(rate: Float64Array): boolean {
    return slowComponents(rate[0]!, rate[1]!, rate[2]!);
  }
  const firstTime: number = frames[0]!.time;
  const lastTime: number = frames[frames.length - 1]!.time;
  function recorded(second: number, centre: Float64Array): boolean {
    if (!close(centre[1]!)) return false;
    const step: number = time / 2;
    // At an end of the recording both neighbours lie inside it.
    let s0: number;
    let s1: number;
    if (second - step < firstTime) {
      s0 = step;
      s1 = 2 * step;
    } else if (second + step > lastTime) {
      s0 = -step;
      s1 = -2 * step;
    } else {
      s0 = -step;
      s1 = step;
    }
    const r0: Float64Array = read!(second + s0);
    const r1: Float64Array = read!(second + s1);
    const w0: number = -s1 / (s0 * (s1 - s0));
    const w1: number = -s0 / (s1 * (s0 - s1));
    const c0: number = centre[0]!;
    const c1: number = centre[1]!;
    const c2: number = centre[2]!;
    const vx: number = w0 * (r0[0]! - c0) + w1 * (r1[0]! - c0);
    const vy: number = w0 * (r0[1]! - c1) + w1 * (r1[1]! - c1);
    const vz: number = w0 * (r0[2]! - c2) + w1 * (r1[2]! - c2);
    return slowComponents(vx, vy, vz);
  }
  // Only the fitted pieces need rates at both ends, including the end far from the support.
  const rates: readonly Float64Array[] | null = read
    ? null
    : frames.map((_: IClipFrame, index: number): Float64Array =>
        measureClipRate(
          (at: number): Float64Array => seen[at]!,
          3,
          findClipNeighbours(frames, index, false),
        ),
      );
  const near: readonly boolean[] = frames.map(
    (frame: IClipFrame, index: number): boolean =>
      rates
        ? close(seen[index]![1]!) && slow(rates[index]!)
        : recorded(frame.time, seen[index]!),
  );

  function edge(index: number): number {
    const from: IClipFrame = frames[index]!;
    const to: IClipFrame = frames[index + 1]!;
    if (from.jumps) return near[index] ? from.time : to.time;
    const seconds: number = to.time - from.time;
    if (seconds <= time) return from.time + seconds / 2;
    const pieces: Float64Array | null = rates ? new Float64Array(12) : null;
    if (rates && pieces)
      for (let c: number = 0; c < 3; ++c)
        Cubic.writeCubicPiece(pieces, 4 * c, seconds, seen[index]![c]!, rates[index]![c]!, seen[index + 1]![c]!, rates[index + 1]![c]!);
    let left: number = 0;
    let right: number = seconds;
    while (right - left > time) {
      const middle: number = (left + right) / 2;
      const second: number = from.time + middle;
      // A local offset can still advance when the recording's clock cannot.
      if (second === from.time + left || second === from.time + right) {
        undecided(from.time + left, from.time + right);
        return second;
      }
      const inside: boolean = read
        ? recorded(second, read(second))
        : close(Cubic.cubicValue(pieces!, 4, middle)) &&
          slowComponents(
            Cubic.cubicRate(pieces!, 0, middle),
            Cubic.cubicRate(pieces!, 4, middle),
            Cubic.cubicRate(pieces!, 8, middle),
          );
      if (inside === near[index]) left = middle;
      else right = middle;
    }
    return from.time + (left + right) / 2;
  }

  const spans: ISpan[] = [];
  let start: number | null = near[0] ? frames[0]!.time : null;
  frames.forEach((frame: IClipFrame, index: number): void => {
    const last: boolean = index === frames.length - 1;
    if (!last && near[index] === near[index + 1]) return;
    if (start === null) {
      if (!last) start = edge(index);
      return;
    }
    const end: number = last ? frame.time : edge(index);
    const before: ISpan | undefined = spans.at(-1);
    if (before && start - before.end <= gap) before.end = end;
    else spans.push({ start, end });
    start = null;
  });
  return spans.filter(
    (span: ISpan): boolean => span.end > span.start && span.end - span.start >= least,
  );
}

/** A contact that may still join the next one. */
interface ISpan {
  readonly start: number;
  end: number;
}
