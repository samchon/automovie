import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieTolerance,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ContactSlip } from "./ContactSlip";
import type { ISlipRun } from "./ISlipRun";
import type { SlipBend } from "./SlipBend";

/** Parts of a stretch between two knots at which a slip is read where it is no rest. */
const PARTS: number = 8;

/**
 * Share of `M h^3` by which a function with a third rate up to `M` can leave the quadratic through
 * its values at both ends and the middle of `h`, as the divisor `72 sqrt 3`.
 */
const BEND: number = 72 * Math.sqrt(3);

/** Times that a part is halved at most. Each one makes the bound of its remainder eight times less. */
const HALVINGS: number = 8;

/**
 * Find the times in which a contact slides on.
 *
 * It rests while its speed could not take it farther than the tolerance in the whole time. What is
 * faster counts as sliding where it goes on by more than two tolerances, since both of its ends may
 * err by one. Where the slip turns round, one run ends and another begins.
 *
 * With a bound of its third rate the slip is halved until no longer run can lie between two
 * readings. Where a whole stretch has no bound, its parts are asked for theirs. A part without one
 * is decided by its readings alone.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.1]: remainder of the polynomial through three evenly spaced readings.
 * @param knots Seconds at which the movement of a side begins a new piece, with both ends, rising.
 * @param bend Bound the third rate of the slip.
 * @param unproved Tell that a run may be hidden, because a bound is missing or the halving ended.
 * @returns Nothing where the slip cannot be read.
 */
export function findSlipRuns(
  slip: ContactSlip,
  knots: readonly number[],
  { distance, time }: IAutoMovieTolerance,
  bend?: SlipBend,
  unproved?: () => void,
  work?: IAutoMovieWorkObserver,
): readonly ISlipRun[] | null {
  const whole: number = knots.at(-1)! - knots[0]!;
  if (whole <= 0) return [];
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
      (one) => AutoMovieGeometryVector3.length(one.slip) > still,
    )
      ? read(PARTS)
      : coarse;
    if (!fine) return null;
    if (!bend) {
      samples.push(...fine);
      continue;
    }
    // A stretch without a bound can still have parts with one.
    const most: number = bend(stretch, stretch, index * (PARTS + 1)) ?? Infinity;
    samples.push(fine[0]!);
    for (let at: number = 2; at < fine.length; at += 2)
      if (!settle(fine[at - 2]!, fine[at - 1]!, fine[at]!, most, 0)) return null;
  }

  /**
   * Add the middle and the end of a part, and halve it until no run can hide between its readings.
   *
   * The quadratic through three evenly spaced readings is at most 5/4 of the greatest of them. It
   * leaves the slip by at most the bound of its third rate times the cube of the length over 124.7.
   * A part at rest may go on by two tolerances in the whole time. One that slides on keeps its way
   * where the control values of the quadratic do. Any other part can hide no run once its whole way
   * is no longer than two tolerances. A part within the tolerance of time is not divided, since the
   * ends of a run are known no better.
   *
   * A part keeps the bound of the one that it was cut from. Without one it asks for its own, and it
   * is not divided where no shorter part can have one either.
   */
  function settle(
    from: ISample,
    middle: ISample,
    to: ISample,
    most: number,
    depth: number,
  ): boolean {
    const span: number = to.second - from.second;
    const known: number | null = most === Infinity
      ? bend?.(from.stretch, { start: from.second, end: to.second }) ?? null
      : most;
    const bound: number = known ?? Infinity;
    const error: number = (bound * span * span * span) / BEND;
    const lengths: readonly number[] = [from, middle, to].map((one) => AutoMovieGeometryVector3.length(one.slip));
    const greatest: number = 1.25 * Math.max(...lengths) + error;
    const rests: boolean = lengths.every((one) => one <= still);
    const alongFrom: number = AutoMovieGeometryVector3.dot(from.slip, middle.slip);
    const alongTo: number = AutoMovieGeometryVector3.dot(to.slip, middle.slip);
    const control: number = 2 * lengths[1]! * lengths[1]! - (alongFrom + alongTo) / 2;
    const settled: boolean = span <= time || (rests
      ? greatest <= 2 * still
      : greatest * span <= 2 * distance ||
        (lengths.every((one) => one > still) &&
          Math.min(alongFrom, control, alongTo) > error * lengths[1]!));
    if (!settled) {
      const left: number = from.second + (middle.second - from.second) / 2;
      const right: number = middle.second + (to.second - middle.second) / 2;
      if (known !== null && depth < HALVINGS && left > from.second && left < middle.second &&
        right > middle.second && right < to.second) {
        const first = slip(from.stretch, left);
        const last = slip(from.stretch, right);
        return first !== null && last !== null &&
          settle(from, { ...from, second: left, slip: first }, middle, bound, depth + 1) &&
          settle(middle, { ...from, second: right, slip: last }, to, bound, depth + 1);
      }
      unproved?.();
    }
    samples.push(middle, to);
    return true;
  }

  /**
   * Bracket the transition between two samples of one stretch within `time`, using
   * Illinois secant with midpoint safeguard on a continuous signed margin.
   */
  const part = (
    before: ISample,
    after: ISample,
    margin: (one: IAutoMovieVector3) => number,
    holds: (one: IAutoMovieVector3) => boolean,
    observed?: (sample: ISample) => void,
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
        } else {
          fLow = margin(low.slip);
          fHigh = margin(high.slip);
          side = 0;
          sinceMid = 0;
        }
      } else {
        fLow = margin(low.slip);
        fHigh = margin(high.slip);
        side = 0;
        sinceMid = 0;
      }
      if (second <= low.second || second >= high.second) return null;
      const value = slip(before.stretch, second);
      if (!value) return null;
      const found = { stretch: before.stretch, second, slip: value };
      observed?.(found);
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
  const close = (last: number, to: number = last): void => {
    const { from, first, parts }: IOpenRun = run!;
    let [sum, way]: [IAutoMovieVector3, number] = [{ x: 0, y: 0, z: 0 }, 0];
    for (const [index, one] of parts.slice(1).entries()) {
      const before: ISample = parts[index]!;
      sum =
        AutoMovieGeometryVector3.addScaled(sum, AutoMovieGeometryVector3.add(before.slip, one.slip), (one.second - before.second) / 2);
      way = Math.max(way, AutoMovieGeometryVector3.length(sum));
    }
    runs.push({ from, to, first, last, way });
    run = null;
  };
  const stopped = (slip: IAutoMovieVector3): boolean =>
    AutoMovieGeometryVector3.length(slip) === 0;
  const final: number = knots.at(-1)!;
  const readAfter = (at: number): IAutoMovieVector3 | null => {
    let left: number = 0;
    let right: number = knots.length - 1;
    while (left < right) {
      work?.debit("operations");
      const middle: number = (left + right + 1) >>> 1;
      if (knots[middle]! <= at) left = middle;
      else right = middle - 1;
    }
    work?.debit("operations");
    const piece: number = Math.min(left, knots.length - 2);
    return slip({ start: knots[piece]!, end: knots[piece + 1]! }, at);
  };
  const restsAfter = (second: number): boolean => {
    const reach: number = Math.min(time, final - second);
    if (!(reach > 0)) return false;
    const middle = readAfter(second + reach / 2);
    const end = readAfter(second + reach);
    return middle !== null && stopped(middle) && end !== null && stopped(end);
  };
  const movingBefore = (sample: ISample, limit: number, direction: IAutoMovieVector3): boolean => {
    const probe: number = Math.max(sample.stretch.start, sample.second - limit);
    if (!(probe < sample.second)) return false;
    const before = slip(sample.stretch, probe);
    return before !== null && AutoMovieGeometryVector3.dot(before, direction) > 0;
  };
  let before: ISample | null = null;
  let pending: number | null = null;
  let reversal: number | undefined;
  let pendingRef: IAutoMovieVector3 | null = null;
  for (const [index, sample] of samples.entries()) {
    const isFast: boolean = AutoMovieGeometryVector3.length(sample.slip) > still;
    const last: ISample | null = before;
    before = sample;
    if (run && pending !== null) {
      if (isFast) {
        close(pending, pending);
        pending = null;
        pendingRef = null;
      } else {
        const direction: IAutoMovieVector3 = pendingRef!;
        if (AutoMovieGeometryVector3.dot(sample.slip, direction) < 0) {
          close(pending, pending);
          pending = null;
          pendingRef = null;
          continue;
        }
        const next = samples[index + 1];
        if (sample.second === sample.stretch.end && next !== undefined && stopped(sample.slip)) {
          if (!stopped(next.slip)) {
            close(pending, pending);
            pending = null;
            pendingRef = null;
            continue;
          }
          if (restsAfter(sample.second) && movingBefore(sample, time, direction))
            close(pending, sample.second);
          else close(pending, pending);
          pending = null;
          pendingRef = null;
          continue;
        }
        continue;
      }
    }
    if (run && last) {
      const turns: boolean = isFast && AutoMovieGeometryVector3.dot(last.slip, sample.slip) < 0;
      if (isFast && !turns) {
        (run as IOpenRun).parts.push(sample);
        continue;
      }
      const ref: IAutoMovieVector3 = last.slip;
      const refLen: number = AutoMovieGeometryVector3.length(ref);
      if (turns) {
        // A reversal has one direction boundary. Bracket that zero once
        // instead of solving two speed thresholds and inserting a rest.
        let leaving: ISample = last;
        let returning: ISample = sample;
        const reversed = part(last, sample,
          (one) => AutoMovieGeometryVector3.dot(one, ref) / refLen,
          (one) => AutoMovieGeometryVector3.dot(one, ref) > 0,
          (seen) => {
            if (AutoMovieGeometryVector3.length(seen.slip) <= still) return;
            if (AutoMovieGeometryVector3.dot(seen.slip, ref) > 0) leaving = seen;
            else returning = seen;
          },
        );
        if (!reversed) return null;
        const at = reversed[1].second;
        if (leaving !== last) (run as IOpenRun).parts.push(leaving);
        close(leaving.second, at);
        run = {
          from: at, first: returning.second,
          parts: returning === sample ? [sample] : [returning, sample],
        };
        continue;
      }
      const split = part(
        last,
        sample,
        (one) => AutoMovieGeometryVector3.length(one) - still,
        (one) => AutoMovieGeometryVector3.length(one) > still && AutoMovieGeometryVector3.dot(one, ref) > 0,
      );
      if (!split) return null;
      const [low] = split;
      if (low !== last) (run as IOpenRun).parts.push(low);
      const next = samples[index + 1];
      const reverses = next && AutoMovieGeometryVector3.length(next.slip) > still &&
        AutoMovieGeometryVector3.dot(next.slip, ref) < 0;
      if (sample.second === sample.stretch.end && next !== undefined && stopped(sample.slip)) {
        if (stopped(next.slip) && restsAfter(sample.second) &&
          movingBefore(sample, time, ref)) {
          close(low.second, sample.second);
        } else {
          close(low.second, low.second);
        }
        continue;
      }
      if (reverses && next.stretch === sample.stretch) {
        // A slow grid reading can lie on either side of the reversal. Locate the
        // direction change before joining the two runs, even when it misses the grid.
        const sign = (one: IAutoMovieVector3): number => AutoMovieGeometryVector3.dot(one, ref) / refLen;
        const splitAt = sign(sample.slip) === 0
          ? [sample, sample] as const
          : sign(sample.slip) > 0
            ? part(sample, next, sign, (one) => sign(one) > 0)
            : part(last, sample, sign, (one) => sign(one) > 0);
        if (!splitAt) return null;
        reversal = splitAt[1].second;
        close(low.second, reversal);
        continue;
      }
      if (AutoMovieGeometryVector3.dot(sample.slip, ref) < 0) {
        close(low.second, low.second);
        continue;
      }
      pending = low.second;
      pendingRef = ref;
      continue;
    }
    if (!isFast) continue;
    const split = last
      ? part(
          last,
          sample,
          (one) => still - AutoMovieGeometryVector3.length(one),
          (one) => AutoMovieGeometryVector3.length(one) <= still,
        )
      : [sample, sample];
    if (!split) return null;
    const first = split[1]!;
    const previous = runs.at(-1);
    const from = reversal ?? (last && previous?.to === last.second ? last.second : first.second);
    reversal = undefined;
    run = { from, first: first.second, parts: first === sample ? [sample] : [first, sample] };
  }
  if (run) {
    const end: number = pending ?? before!.second;
    close(end, end);
  }

  // The slip rises from 0 and falls to it, and there its speed is that of a rest. A run begins where that is a knot.
  const sliding = runs.filter(({ way }) => way > 2 * distance);
  const beside = (second: number, low: number, high: number): number => {
    let left: number = 0;
    let right: number = knots.length;
    while (left < right) {
      work?.debit("operations");
      const middle: number = left + Math.floor((right - left) / 2);
      if (knots[middle]! < second) left = middle + 1;
      else right = middle;
    }
    work?.debit("operations");
    const knot = knots[left] === second || second === low ? knots[left] : knots[left - 1];
    return knot !== undefined && knot >= low && knot <= high && Math.abs(knot - second) <= time
      ? knot
      : second;
  };
  const settled: ISlipRun[] = [];
  for (const [index, { first, last, from: begin, to: end }] of sliding.entries()) {
    const known: ISlipRun | undefined = settled.at(-1);
    const joins: boolean = known !== undefined &&
      (begin === known.to || first - known.last <= time);
    const from: number = joins
      ? known!.to
      : beside(begin, (known?.to ?? knots[0])!, begin);
    const next: number | undefined = sliding[index + 1]?.from;
    const to: number = next !== undefined && next - end <= time
      ? end
      : beside(end, end, (next ?? knots.at(-1))!);
    if (to > from) settled.push({ from, to, first, last });
  }
  return settled;
}

/** A slip at a second of a stretch. */
interface ISample {
  readonly stretch: IAutoMovieMotionInterval;
  readonly second: number;
  readonly slip: IAutoMovieVector3;
}

/** A run with the way that it slides, metres. */
interface IOpenRun {
  readonly from: number;
  readonly first: number;
  readonly parts: ISample[];
}
