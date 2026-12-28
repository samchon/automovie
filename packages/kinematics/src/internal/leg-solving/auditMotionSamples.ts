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
  const { seconds, sampleRate, breaks, drift, jerk, evaluate } = props;
  if (!drift && !jerk) return [];
  const first = seconds[0] ?? 0;
  const last = seconds.at(-1) ?? first;
  const invalid = (reason: string) => [{ start: first, end: last, reason }];
  // Guard overflowed sample rate or span length before computing frame spacing.
  const validClock = seconds.length >= 2 &&
    last - first > 0 &&
    last - first < Infinity &&
    sampleRate > 0 && sampleRate < Infinity;
  if (!validClock)
    return invalid("A motion audit needs a finite clock and at least two frames.");
  if (drift && (!Number.isSafeInteger(drift.substeps) || drift.substeps < 1))
    return invalid("Drift needs a positive whole number of interior samples.");
  for (let index = 0; index < seconds.length; ++index) {
    const second = seconds[index]!;
    const expected = first + index / sampleRate;
    const rounding = 4 * Number.EPSILON * Math.max(1, Math.abs(first), Math.abs(expected));
    const ordered = (index === 0 || second > seconds[index - 1]!) &&
      (!jerk || Math.abs(second - expected) <= rounding);
    if (!ordered)
      return invalid("Motion samples must follow the declared frame clock.");
  }
  const jerkSupported = !jerk || (
    jerk.minHz >= 0 && jerk.minHz <= jerk.maxHz && jerk.maxHz < sampleRate / 2 &&
    jerk.maxWindowSeconds > 0 && jerk.maxWindowSeconds < Infinity
  );
  const unsupported = !jerkSupported;
  const ends = [...new Set(breaks.filter((t) => t > first && t < last))].sort((a, b) => a - b);
  ends.push(last);
  const rows: auditMotionSamples.IRow[] = [];
  let start = first;
  let begin = 0;
  for (const end of ends) {
    let after = begin;
    while (after < seconds.length && seconds[after]! <= end) ++after;
    const samples = jerk && !unsupported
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
    if (drift) {
      const times = seconds.slice(begin, after);
      if (times[0] !== start) times.unshift(start);
      if (times.at(-1) !== end) times.push(end);
      const parts = drift.substeps + 1;
      const distinct = times.every((t, i) => {
        if (i === 0) return true;
        const before = times[i - 1]!;
        const step = (t - before) / parts;
        return before + step > before && t - step < t;
      });
      if (!distinct) {
        rows.push({ start, end, reason: "Interior times collapse at this clock resolution." });
        start = end;
        begin = seconds[after - 1] === end ? after - 1 : after;
        continue;
      }
      deviation = measureSubframeDrift({ seconds: times, evaluate: read, substeps: drift.substeps });
    } else if (samples?.length)
      for (let i = begin; i < after; ++i) read(seconds[i]!);
    if (missing) rows.push({ start, end, reason: "A coordinate sample is unavailable." });
    else {
      const band = samples && jerk ? auditBandpassJerk({ ...jerk, samples, sampleRate }) : undefined;
      const reason = unsupported
        ? "The requested jerk band must be below Nyquist with a finite positive window."
        : band?.undecided ? "No frequency bin in the requested band on this stretch." : undefined;
      rows.push({
        start,
        end,
        ...(deviation && { drift: deviation }),
        ...(band && { jerk: band }),
        ...(reason && { reason }),
      });
    }
    start = end;
    begin = seconds[after - 1] === end ? after - 1 : after;
  }
  return rows;
}

export namespace auditMotionSamples {
  /** One requested scalar coordinate and its sampling clock. */
  export interface IProps {
    readonly seconds: readonly number[];
    readonly breaks: readonly number[];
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
