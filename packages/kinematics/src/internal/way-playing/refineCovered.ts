import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ICoveredWay } from "./ICoveredWay";

/**
 * Halve the moving spans between some seconds until the covered length is proven to be within
 * a distance, and tell what stays open where it cannot be.
 *
 * Over a span of `h` seconds the velocity leaves the line between its two end readings `u` and `w`
 * by at most `J t (h - t) / 2`, where `J` bounds its second rate. The length of that line lies
 * between `h |u + w| / 2` and the trapezoidal sum `h (|u| + |w|) / 2`. So the covered length up to
 * any second of the span misses the sum over evenly changing speed by at most
 * `J h^3 / 12 + h (|u| + |w| - |u + w|) / 2`.
 *
 * The answer is proven when the bounds of all spans together stay within the distance. A span
 * without a `J` is never proven, and a middle reading only guides its halving. Halving ends
 * without a proof at the time tolerance, at a span with no binary64 second inside, when it no
 * longer lowers the bound, or at the limit of spans. The spans found by then are answered.
 */
export function refineCovered({
  knots,
  stands,
  read,
  jerk,
  tolerance: { distance, time },
}: refineCovered.IProps): IAutoMovieStagingResult<refineCovered.IRefined> {
  let spans: ISpan[] = [];
  for (let index: number = 1; index < knots.length; ++index) {
    const start: number = knots[index - 1]!;
    const end: number = knots[index]!;
    if (stands(start, end)) {
      spans.push({ start, end, first: STILL, last: STILL, middle: null, speeds: [0, 0], miss: 0, proven: true });
      continue;
    }
    const first: IAutoMovieStagingResult<refineCovered.IReading> = read(start, "right");
    if (!first.success) return first;
    const last: IAutoMovieStagingResult<refineCovered.IReading> = read(end, "left");
    if (!last.success) return last;
    const one: IAutoMovieStagingResult<ISpan> = weigh(start, end, first.value, last.value);
    if (!one.success) return one;
    spans.push(one.value);
  }

  const length: number = spans.length === 0 ? time : Math.max(knots.at(-1)! - knots[0]!, time);
  const isOver = ({ start, end, miss }: ISpan): boolean => miss > distance * ((end - start) / length);
  const halves = (span: ISpan): boolean => {
    const { start, end } = span;
    const middle: number = start + (end - start) / 2;
    return isOver(span) && end - start > time && middle > start && middle < end;
  };
  let open: refineCovered.IOpen | null = null;
  let stalled: boolean = false;
  for (;;) {
    let miss: number = 0;
    let proven: boolean = true;
    for (const span of spans) {
      miss += span.miss;
      proven &&= span.proven;
    }
    if (proven && miss <= distance) break;
    let count: number = 0;
    for (const span of spans) if (halves(span)) ++count;
    const cause: refineCovered.IOpen["cause"] | null = stalled
      ? "stalled"
      : count === 0
        ? proven ? "resolution" : "unbounded"
        : spans.length + count > SPANS
          ? "limit"
          : null;
    if (cause !== null) {
      const { start, end } = spans.find((span) => !span.proven || isOver(span)) ?? spans[0]!;
      open = { start, end, miss, cause };
      break;
    }
    const next: ISpan[] = [];
    let before: number = 0;
    let after: number = 0;
    for (const span of spans) {
      if (!halves(span)) {
        next.push(span);
        continue;
      }
      const second: number = span.start + (span.end - span.start) / 2;
      const middle: IAutoMovieStagingResult<refineCovered.IReading> = span.middle === null
        ? read(second, "left")
        : { success: true, value: span.middle };
      if (!middle.success) return middle;
      const lower: IAutoMovieStagingResult<ISpan> = weigh(span.start, second, span.first, middle.value);
      if (!lower.success) return lower;
      const upper: IAutoMovieStagingResult<ISpan> = weigh(second, span.end, middle.value, span.last);
      if (!upper.success) return upper;
      before += span.miss;
      after += lower.value.miss + upper.value.miss;
      next.push(lower.value, upper.value);
    }
    stalled = before < Infinity && after > STALL * before;
    // A round that raised the bound is not the better candidate.
    if (!stalled || after <= before) spans = next;
  }

  let metres: number = 0;
  const steps: ICoveredWay.IStep[] = spans.map(({ start, end, speeds }): ICoveredWay.IStep => {
    const step: ICoveredWay.IStep = { start, end, metres, speeds };
    metres += ((speeds[0] + speeds[1]) / 2) * (end - start);
    return step;
  });
  return { success: true, value: { steps, open } };

  /** Bound a span by its end readings, or guide its halving where it has no bound. */
  function weigh(
    start: number,
    end: number,
    first: refineCovered.IReading,
    last: refineCovered.IReading,
  ): IAutoMovieStagingResult<ISpan> {
    const span: number = end - start;
    const speeds: readonly [number, number] = [speedOf(first.rate), speedOf(last.rate)];
    const bend: number = Math.max(
      0,
      speeds[0] +
        speeds[1] -
        speedOf([first.rate[0] + last.rate[0], first.rate[1] + last.rate[1], first.rate[2] + last.rate[2]]),
    );
    const bound: number | null = jerk(start, end, first.apart);
    if (bound !== null) {
      const miss: number = (bound * span * span * span) / 12 + (span / 2) * bend;
      return { success: true, value: { start, end, first, last, middle: null, speeds, miss, proven: true } };
    }
    const second: number = start + span / 2;
    let middle: refineCovered.IReading | null = null;
    let miss: number = (span / 2) * bend;
    if (span > time && second > start && second < end) {
      const found: IAutoMovieStagingResult<refineCovered.IReading> = read(second, "left");
      if (!found.success) return found;
      middle = found.value;
      miss = (Math.abs(speeds[0] + speeds[1] - 2 * speedOf(middle.rate)) * span) / 4;
    }
    return { success: true, value: { start, end, first, last, middle, speeds, miss, proven: false } };
  }
}

export namespace refineCovered {
  /** What the movement gives at one second. */
  export interface IReading {
    /** Metres per second of one frame as the other one sees it. */
    readonly rate: readonly [number, number, number];

    /** Metres between both frames. */
    readonly apart: number;
  }

  export interface IProps {
    /** Rising seconds, between which no curve behind the readings has a knot. */
    readonly knots: readonly number[];

    /** Whether nothing moves between two seconds, so no reading is taken. */
    readonly stands: (start: number, end: number) => boolean;

    readonly read: (second: number, side: "left" | "right") => IAutoMovieStagingResult<IReading>;

    /**
     * Greatest second rate of the velocity between two seconds, in m/s^3, from the metres between
     * the frames at the first one. `Infinity` where only a shorter span has a bound, `null` where
     * none has.
     */
    readonly jerk: (start: number, end: number, apart: number) => number | null;

    /** Metres by which the covered length may miss, and seconds below which halving ends. */
    readonly tolerance: { readonly distance: number; readonly time: number };
  }

  export interface IRefined {
    readonly steps: ICoveredWay;

    /** What is not proven, or `null` when the whole length is within the distance. */
    readonly open: IOpen | null;
  }

  export interface IOpen {
    /** The first second of the first span that is not proven. */
    readonly start: number;

    /** Its last second. */
    readonly end: number;

    /** Metres that the bounds or guides of all spans add up to. */
    readonly miss: number;

    readonly cause: "unbounded" | "resolution" | "stalled" | "limit";
  }
}

/** Most spans that one call holds. Reaching it proves nothing. */
const SPANS: number = 131_072;

/** A round that keeps more than this share of the bounds it halved has stopped gaining. */
const STALL: number = 0.75;

/** The reading of a span in which nothing moves. */
const STILL: refineCovered.IReading = { rate: [0, 0, 0], apart: 0 };

/** A span that is still open to halving. */
interface ISpan {
  readonly start: number;
  readonly end: number;
  readonly first: refineCovered.IReading;
  readonly last: refineCovered.IReading;

  /** The middle reading that guided a span without a bound. */
  readonly middle: refineCovered.IReading | null;

  readonly speeds: readonly [number, number];
  readonly miss: number;
  readonly proven: boolean;
}

function speedOf([x, y, z]: readonly [number, number, number]): number {
  return Math.sqrt(x * x + y * y + z * z);
}
