import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieTolerance,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ContactSlip } from "./ContactSlip";
import type { ISlipRun } from "./ISlipRun";

/** Parts of a stretch between two knots at which a slip is read where it is no rest. */
const PARTS: number = 8;

/**
 * Find the times in which a contact slides on.
 *
 * It rests while its speed could not take it farther than the tolerance in the whole time. What is
 * faster counts as sliding where it goes on by more than two tolerances, since both of its ends may
 * err by one. Where the slip turns round, one run ends and another begins.
 *
 * @param knots Seconds at which the movement of a side begins a new piece, with both ends, rising.
 * @returns Nothing where the slip cannot be read.
 */
export function findSlipRuns(
  slip: ContactSlip,
  knots: readonly number[],
  { distance, time }: IAutoMovieTolerance,
): readonly ISlipRun[] | null {
  const whole: number = knots.at(-1)! - knots[0]!;
  if (!(whole > 0)) return [];
  const still: number = distance / whole;
  const samples: ISample[] = [];
  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const grid: ISample[] = [];
    const read = (count: number): readonly ISample[] | null => {
      const found: ISample[] = [];
      for (let part: number = 0; part <= count; ++part) {
        const second: number = part === count
          ? end
          : stretch.start + (part * (end - stretch.start)) / count;
        const sample: number = index * (PARTS + 1) + (part * PARTS) / count;
        const slot = sample - index * (PARTS + 1);
        if (!grid[slot]) {
          const one = slip(stretch, second, sample);
          if (!one) return null;
          grid[slot] = { stretch, second, slip: one };
        }
        found.push(grid[slot]!);
      }
      return found;
    };
    const coarse: readonly ISample[] | null = read(2);
    const fine: readonly ISample[] | null = coarse?.some(
      (one) => V.length(one.slip) > still,
    )
      ? read(PARTS)
      : coarse;
    if (!fine) return null;
    samples.push(...fine);
  }

  /**
   * Bracket the transition between two samples of one stretch within `time`, using
   * Illinois secant with midpoint safeguard on a continuous signed margin.
   */
  const part = (
    before: ISample,
    after: ISample,
    margin: (one: Vector) => number,
    holds: (one: Vector) => boolean,
  ): readonly [ISample, ISample] | null => {
    let low = before;
    let high = after;
    if (before.stretch !== after.stretch) return [low, high];
    let fLow: number = margin(low.slip);
    let fHigh: number = margin(high.slip);
    let side: number = 0;
    let sinceMid: number = 0;
    while (high.second - low.second > time) {
      const span: number = high.second - low.second;
      const step: number = Math.min(span * 0.5, Math.max(time * 0.5, Number.EPSILON * Math.abs(high.second)));
      let second: number = low.second + span / 2;
      if (
        sinceMid < 4 &&
        ((fLow >= 0 && fHigh <= 0) || (fLow <= 0 && fHigh >= 0))
      ) {
        const denom: number = fHigh - fLow;
        if (denom !== 0) {
          const secant: number = low.second - (fLow * span) / denom;
          const pad: number = Math.min(span * 0.25, step);
          second = Math.min(high.second - pad, Math.max(low.second + pad, secant));
          sinceMid += 1;
        }
      } else {
        sinceMid = 0;
      }
      if (!(low.second < second && second < high.second)) return null;
      const value = slip(before.stretch, second);
      if (!value) return null;
      const found = { stretch: before.stretch, second, slip: value };
      const fMid: number = margin(value);
      if (holds(value)) {
        low = found;
        fLow = fMid;
        if (side === -1) fHigh *= 0.5;
        side = -1;
      } else {
        high = found;
        fHigh = fMid;
        if (side === 1) fLow *= 0.5;
        side = 1;
      }
    }
    return [low, high];
  };

  const runs: (ISlipRun & { readonly way: number })[] = [];
  let run: IOpenRun | null = null;
  const close = (last: number): void => {
    const { first, parts }: IOpenRun = run!;
    let [sum, way]: [Vector, number] = [{ x: 0, y: 0, z: 0 }, 0];
    for (const [index, one] of parts.slice(1).entries()) {
      const before: ISample = parts[index]!;
      sum =
        V.addScaled(sum, V.add(before.slip, one.slip), (one.second - before.second) / 2);
      way = Math.max(way, V.length(sum));
    }
    runs.push({ from: first, to: last, first, last, way });
    run = null;
  };
  let before: ISample | null = null;
  for (const sample of samples) {
    const isFast: boolean = V.length(sample.slip) > still;
    const last: ISample | null = before;
    before = sample;
    if (run && last) {
      const turns: boolean = isFast && V.dot(last.slip, sample.slip) < 0;
      if (isFast && !turns) {
        (run as IOpenRun).parts.push(sample);
        continue;
      }
      const ref: Vector = last.slip;
      const refLen: number = V.length(ref);
      const split = part(
        last,
        sample,
        turns && refLen > 0
          ? (one) => V.dot(one, ref) / refLen - still
          : (one) => V.length(one) - still,
        (one) => V.length(one) > still && V.dot(one, ref) > 0,
      );
      if (!split) return null;
      const [low, high] = split;
      if (low !== last) (run as IOpenRun).parts.push(low);
      close(low.second);
      if (turns) {
        // The far side of the first bracket can still be at rest. Find
        // the first fast sample of the return before fitting its direction.
        const back = V.length(high.slip) > still
          ? high
          : part(high, sample, (one) => still - V.length(one), (one) => V.length(one) <= still)?.[1];
        if (!back) return null;
        run = { first: back.second, parts: back === sample ? [sample] : [back, sample] };
      }
      continue;
    }
    if (!isFast) continue;
    const split = last
      ? part(
          last,
          sample,
          (one) => still - V.length(one),
          (one) => V.length(one) <= still,
        )
      : [sample, sample];
    if (!split) return null;
    const first = split[1]!;
    run =
      { first: first.second, parts: first === sample ? [sample] : [first, sample] };
  }
  if (run) close(before!.second);

  // The slip rises from 0 and falls to it, and there its speed is that of a rest. A run begins where that is a knot.
  const sliding = runs.filter(({ way }) => way > 2 * distance);
  const beside = (second: number, low: number, high: number): number => {
    let left: number = 0;
    let right: number = knots.length;
    while (left < right) {
      const middle: number = left + Math.floor((right - left) / 2);
      if (knots[middle]! < second) left = middle + 1;
      else right = middle;
    }
    const knot = knots[left] === second || second === low ? knots[left] : knots[left - 1];
    return knot !== undefined && knot >= low && knot <= high && Math.abs(knot - second) <= time
      ? knot
      : second;
  };
  const settled: ISlipRun[] = [];
  for (const [index, { first, last }] of sliding.entries()) {
    const known: ISlipRun | undefined = settled.at(-1);
    const joins: boolean = known !== undefined &&
      first - known.last <= time;
    const from: number = joins
      ? known!.to
      : beside(first, (known?.to ?? knots[0])!, first);
    const next: number | undefined = sliding[index + 1]?.first;
    const to: number = next !== undefined && next - last <= time
      ? last
      : beside(last, last, (next ?? knots.at(-1))!);
    if (to > from) settled.push({ from, to, first, last });
  }
  return settled;
}

/** A slip at a second of a stretch. */
interface ISample {
  readonly stretch: IAutoMovieMotionInterval;
  readonly second: number;
  readonly slip: Vector;
}

/** A run with the way that it slides, metres. */
interface IOpenRun {
  readonly first: number;
  readonly parts: ISample[];
}
