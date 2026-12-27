import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as M,
} from "@automovie/geometry";
import type {
  IAutoMovieClipContactFound,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipNeighbour } from "./IClipNeighbour";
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
  function close(height: number): boolean {
    return Math.abs(height) <= distance;
  }
  function slow(rate: Float64Array): boolean {
    return M.hypot(rate[0]!, rate[1]!, rate[2]!) <= speed;
  }
  function recorded(second: number, centre: Float64Array): boolean {
    if (!close(centre[1]!)) return false;
    const step: number = time / 2;
    // At an end of the recording both neighbours lie inside it.
    const beside: readonly number[] = second - step < frames[0]!.time
      ? [step, 2 * step]
      : second + step > frames.at(-1)!.time
        ? [-step, -2 * step]
        : [-step, step];
    const rows: readonly Float64Array[] = [
      centre,
      ...beside.map((seconds: number): Float64Array => read!(second + seconds)),
    ];
    return slow(
      measureClipRate(
        (at: number): Float64Array => rows[at]!,
        3,
        beside.map(
          (seconds: number, order: number): IClipNeighbour => ({
            index: order + 1,
            from: 0,
            seconds,
          }),
        ),
      ),
    );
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
          M.hypot(
            Cubic.cubicRate(pieces!, 0, middle),
            Cubic.cubicRate(pieces!, 4, middle),
            Cubic.cubicRate(pieces!, 8, middle),
          ) <= speed;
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
