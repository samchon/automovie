import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as M,
} from "@automovie/geometry";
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
 * @reference orangeduck/Motion-Matching@57b7250e0d34 resources/generate_database.py
 *   lines 160 to 176, MIT. The rule of the speed below a stated threshold. The majority
 *   over a window is replaced by the two stated durations. No code is taken.
 * @reference facebookresearch/momentum@fbe46119a015
 *   momentum/character_solver/support_contacts.cpp lines 148 to 178, MIT. The rule of the
 *   distance to a stated plane. No code is taken.
 * @param seen The point seen from its support at each sample, `+Y` along the normal.
 * @param read The same at any second, for a recording whose keys state their rates. Its
 *   speed is then read beside each second. Else it is `null`, and the speed comes from
 *   the samples, because between two linear keys it is only their mean.
 */
export function findContactSpans(
  { speed, distance, gap, least }: IAutoMovieClipContactFound,
  frames: readonly IClipFrame[],
  seen: readonly Float64Array[],
  time: number,
  read: ((second: number) => Float64Array) | null,
): readonly IAutoMovieMotionInterval[] {
  const slope = (
    point: (second: number) => Float64Array,
    second: number,
  ): Float64Array => {
    const step: number = time / 2;
    // At an end of the recording both neighbours lie inside it.
    const beside: readonly number[] = second - step < frames[0]!.time
      ? [step, 2 * step]
      : second + step > frames.at(-1)!.time
        ? [-step, -2 * step]
        : [-step, step];
    const rows: readonly Float64Array[] = [0, ...beside].map((seconds) =>
      point(second + seconds),
    );
    return measureClipRate(
      (at) => rows[at]!,
      3,
      beside.map((seconds, order) => ({ index: order + 1, from: 0, seconds })),
    );
  };
  const rates: readonly Float64Array[] = frames.map((frame, index) => (read
    ? slope(read, frame.time)
    : measureClipRate(
        (at) => seen[at]!,
        3,
        findClipNeighbours(frames, index, false),
      )));
  const touches = (place: number, rate: readonly number[]): boolean =>
    M.hypot(rate[0]!, rate[1]!, rate[2]!) <= speed &&
      Math.abs(place) <= distance;
  const near: readonly boolean[] = frames.map((_, index) =>
    touches(seen[index]![1]!, [...rates[index]!]),
  );

  const edge = (index: number): number => {
    const from: IClipFrame = frames[index]!;
    const to: IClipFrame = frames[index + 1]!;
    if (from.jumps) return near[index] ? from.time : to.time;
    const seconds: number = to.time - from.time;
    const pieces: Float64Array = new Float64Array(12);
    for (const c of [0, 1, 2])
      Cubic.writeCubicPiece(pieces, 4 * c, seconds, seen[index]![c]!, rates[index]![c]!, seen[index + 1]![c]!, rates[index + 1]![c]!);
    let left: number = 0;
    let right: number = seconds;
    while (right - left > time) {
      const middle: number = (left + right) / 2;
      const inside: boolean = read
        ? touches(read(from.time + middle)[1]!, [
            ...slope(read, from.time + middle),
          ])
        : touches(
            Cubic.cubicValue(pieces, 4, middle),
            [0, 4, 8].map((offset) => Cubic.cubicRate(pieces, offset, middle)),
          );
      if (inside === near[index]) left = middle;
      else right = middle;
    }
    return from.time + (left + right) / 2;
  };

  const spans: { start: number; end: number }[] = [];
  let start: number | null = near[0] ? frames[0]!.time : null;
  frames.forEach((frame, index) => {
    const last: boolean = index === frames.length - 1;
    if (!last && near[index] === near[index + 1]) return;
    if (start === null) {
      if (!last) start = edge(index);
      return;
    }
    const end: number = last ? frame.time : edge(index);
    const before: { start: number; end: number } | undefined = spans.at(-1);
    if (before && start - before.end <= gap) before.end = end;
    else spans.push({ start, end });
    start = null;
  });
  return spans.filter(
    (span) => span.end > span.start && span.end - span.start >= least,
  );
}
