import { auditBandpassJerk } from "./auditBandpassJerk";
import { measureSubframeDrift } from "./measureSubframeDrift";

/**
 * Sample a requested coordinate on each uninterrupted stretch.
 *
 * A cut not on a frame bounds the two chords, but never changes the spacing of a
 * frequency transform. Each stretch owns the inward limit at either end.
 * These are measurements at the requested samples, not bounds between samples.
 */
export function auditMotionSamples(
  props: auditMotionSamples.IProps,
): readonly auditMotionSamples.IRow[] {
  const { seconds, sampleRate, breaks, unavailable, drift, jerk, evaluate } = props;
  if (!drift && !jerk) return [];
  const first = seconds[0] ?? 0;
  const last = seconds.at(-1) ?? first;
  const invalid = (reason: string) => [{ start: first, end: last, reason }];
  // Guard overflowed span length and non-increasing samples before running any measurement.
  const validSpan = seconds.length >= 2 &&
    last - first > 0 &&
    last - first < Infinity &&
    seconds.every((second, index) =>
      Math.abs(second) < Infinity && (index === 0 || second > seconds[index - 1]!),
    );
  if (!validSpan)
    return invalid("A motion audit needs a finite clock and at least two frames.");

  const driftReason = drift && (!Number.isSafeInteger(drift.substeps) || drift.substeps < 1)
    ? "Drift needs a positive whole number of interior samples."
    : undefined;
  const runDrift = drift !== undefined && driftReason === undefined;

  let jerkReason: string | undefined;
  if (jerk !== undefined) {
    const validRate = sampleRate > 0 && sampleRate < Infinity;
    if (!validRate) {
      jerkReason = "A motion audit needs a finite clock and at least two frames.";
    } else {
      let uniform = true;
      for (let index = 0; index < seconds.length; ++index) {
        const second = seconds[index]!;
        const expected = first + index / sampleRate;
        const rounding = 4 * Number.EPSILON * Math.max(1, Math.abs(first), Math.abs(expected));
        if (Math.abs(second - expected) > rounding) {
          uniform = false;
          break;
        }
      }
      if (!uniform) {
        jerkReason = "Motion samples must follow the declared frame clock.";
      } else if (!(
        jerk.minHz >= 0 &&
        jerk.minHz <= jerk.maxHz &&
        jerk.maxHz < sampleRate / 2 &&
        jerk.maxWindowSeconds > 0 &&
        jerk.maxWindowSeconds < Infinity
      )) {
        jerkReason = "The requested jerk band must be below Nyquist with a finite positive window.";
      }
    }
  }
  const runJerk = jerk !== undefined && jerkReason === undefined;

  if (!runDrift && !runJerk)
    return invalid(joinReasons([driftReason, jerkReason])!);

  // Partition [first, last] around any unavailable gaps so measurable stretches never bridge them.
  const gaps: { readonly start: number; readonly end: number; readonly reason: string }[] = [];
  if (unavailable && unavailable.length > 0) {
    const clipped = unavailable
      .map((gap) => ({
        start: Math.max(first, gap.start),
        end: Math.min(last, gap.end),
        reason: gap.reason,
      }))
      .filter((gap) => gap.end > gap.start)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    for (const gap of clipped) {
      const prior = gaps.at(-1);
      if (prior && gap.start <= prior.end) {
        gaps[gaps.length - 1] = {
          start: prior.start,
          end: Math.max(prior.end, gap.end),
          reason: prior.reason === gap.reason ? prior.reason : joinReasons([prior.reason, gap.reason])!,
        };
      } else {
        gaps.push(gap);
      }
    }
  }

  const cleanBreaks = [...new Set(breaks.filter((t) => t > first && t < last))].sort((a, b) => a - b);
  const rows: auditMotionSamples.IRow[] = [];

  const auditSegment = (segStart: number, segEnd: number): void => {
    const ends = cleanBreaks.filter((t) => t > segStart && t < segEnd);
    ends.push(segEnd);
    let start = segStart;
    let begin = 0;
    while (begin < seconds.length && seconds[begin]! < segStart) ++begin;
    for (const end of ends) {
      let after = begin;
      while (after < seconds.length && seconds[after]! <= end) ++after;
      const samples = runJerk
        ? new Float64Array(after - begin < 4 ? 0 : after - begin)
        : null;
      let frame = begin;
      let missing = false;
      const point = new Float64Array(1);
      const read = (second: number): Float64Array => {
        const value = evaluate(second, second === end ? "left" : "right");
        // Guard overflowed coordinate evaluation before accumulating drift or spectrum.
        const bounded = Math.abs(value) < Infinity;
        if (!bounded) missing = true;
        // The chord reader visits successive frame ends exactly once, ahead of
        // their interior samples. Keep only those ends on the frequency grid.
        if (samples?.length && frame < after && second === seconds[frame]) {
          samples[frame - begin] = value;
          ++frame;
        }
        point[0] = value;
        return point;
      };
      let deviation: measureSubframeDrift.IResult | undefined;
      let collapseReason: string | undefined;
      if (runDrift) {
        const times = seconds.slice(begin, after);
        if (times[0] !== start) times.unshift(start);
        if (times.at(-1) !== end) times.push(end);
        const parts = drift!.substeps + 1;
        const distinct = times.every((t, i) => {
          if (i === 0) return true;
          const before = times[i - 1]!;
          const step = (t - before) / parts;
          return before + step > before && t - step < t;
        });
        if (!distinct) {
          collapseReason = "Interior times collapse at this clock resolution.";
          if (samples?.length)
            for (let i = begin; i < after; ++i) read(seconds[i]!);
        } else {
          deviation = measureSubframeDrift({ seconds: times, evaluate: read, substeps: drift!.substeps });
        }
      } else if (samples?.length) {
        for (let i = begin; i < after; ++i) read(seconds[i]!);
      }
      if (missing) {
        rows.push({
          start,
          end,
          reason: joinReasons(["A coordinate sample is unavailable.", driftReason, collapseReason, jerkReason])!,
        });
      } else {
        const band = samples && jerk ? auditBandpassJerk({ ...jerk, samples, sampleRate }) : undefined;
        const reason = joinReasons([
          driftReason,
          collapseReason,
          jerkReason,
          band?.undecided ? "No frequency bin in the requested band on this stretch." : undefined,
        ]);
        rows.push({
          start,
          end,
          ...(deviation && { drift: deviation }),
          ...(band && { jerk: band }),
          ...(reason && { reason }),
        });
      }
      start = end;
      begin = after > 0 && seconds[after - 1] === end ? after - 1 : after;
    }
  };

  let cursor = first;
  for (const gap of gaps) {
    if (gap.start > cursor) auditSegment(cursor, gap.start);
    rows.push({ start: gap.start, end: gap.end, reason: gap.reason });
    cursor = gap.end;
  }
  if (cursor < last) auditSegment(cursor, last);
  return rows;
}

function joinReasons(reasons: readonly (string | undefined)[]): string | undefined {
  const unique: string[] = [];
  for (const reason of reasons) {
    if (reason !== undefined && !unique.includes(reason)) unique.push(reason);
  }
  return unique.length > 0 ? unique.join(" ") : undefined;
}

export namespace auditMotionSamples {
  /** One requested scalar coordinate and its sampling clock. */
  export interface IProps {
    readonly seconds: readonly number[];
    readonly breaks: readonly number[];
    readonly unavailable?: readonly {
      readonly start: number;
      readonly end: number;
      readonly reason: string;
    }[];
    readonly sampleRate: number;
    readonly evaluate: (second: number, side: "left" | "right") => number;
    readonly drift?: { readonly substeps: number };
    readonly jerk?: Required<Omit<auditBandpassJerk.IProps, "samples" | "sampleRate">>;
  }

  /** Results on one side of all cuts, or why a measurement was unavailable. */
  export interface IRow {
    readonly start: number;
    readonly end: number;
    readonly drift?: measureSubframeDrift.IResult;
    readonly jerk?: auditBandpassJerk.IResult;
    readonly reason?: string;
  }
}
