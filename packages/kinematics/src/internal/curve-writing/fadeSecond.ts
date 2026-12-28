import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { curveState } from "../motion-measuring/curveState";
import { fadeCandidates } from "./fadeCandidates";
import { limitReturn } from "./limitReturn";

/**
 * Find the first second at which a coordinate can have come back to a course within its limit of acceleration.
 *
 * What it is away in value `x` and in rate `r` runs out as one cubic, as `fadeCurve` writes it. Over `T` seconds
 * that takes `x (12 d / T - 6) / T^2 + r (6 d / T - 4) / T` at `d` seconds behind its begin. The course below adds its
 * own acceleration, which like this one is straight between two knots. So the limit holds everywhere when it holds at
 * the begin, at each knot, where the course crosses either limit and at the end, and each of these is a cubic equation for `T`. The least `T` that keeps
 * the limit is either the first one that is allowed, the place of a knot or a root of such an equation. Where the
 * course alone passes the limit, its own acceleration there takes the place of it.
 *
 * @param curve The course, or `null` where it stands.
 * @param away What the coordinate has more than the course at `second`, in units and in units per second.
 * @param limit Greatest acceleration, units per square second.
 * @param least The first second at which it may end.
 * @param most The last second at which it may end, and the answer where the limit asks for more.
 */
export function fadeSecond(
  curve: IAutoMovieStagedCurve | null,
  second: number,
  away: { readonly value: number; readonly rate: number },
  limit: number,
  least: number,
  most: number,
): number {
  const { value, rate } = away;
  const longest: number = most - second;
  const below = (at: number, side: AutoMovieCompilerSide): number =>
    curve === null ? 0 : curveState(curve, at, side)[2][0]!;
  const allowed = (base: number): number => Math.max(limit, Math.abs(base));
  const knots: number[] = curve === null
    ? []
    : listCurveKnots(curve, second, most);
  const lines: ILine[] = [];
  const pushLine = (start: number, end: number, from: number, to: number): void => {
    const last = lines.at(-1);
    if (
      last !== undefined &&
      last.end === start &&
      last.from === last.to &&
      from === to &&
      last.to === from
    ) {
      lines[lines.length - 1] = { start: last.start, end, from, to };
      return;
    }
    lines.push({ start, end, from, to });
  };
  let begin: number = second;
  for (const stop of [...knots.sort((a, b) => a - b), most]) {
    if (stop <= begin) continue;
    const from: number = below(begin, "right");
    const to: number = below(stop, "left");
    // The allowance follows the absolute course outside its stated
    // limit. On each side of a crossing it is linear again.
    let start: number = begin - second;
    let base: number = from;
    for (const edge of (from < to ? [-limit, limit] : [limit, -limit])) {
      if (!(Math.min(from, to) < edge && edge < Math.max(from, to))) continue;
      const end: number = begin - second +
        (stop -
        begin) * ((edge -
        from) /
        (to -
        from));
      if (start < end && end < stop - second) {
        pushLine(start, end, base, edge);
        start = end;
        base = edge;
      }
    }
    if (start < stop - second)
      pushLine(start, stop - second, base, to);
    begin = stop;
  }
  if (lines.length === 0) return most;

  const spans: readonly number[] = fadeCandidates(
    lines,
    value,
    rate,
    limit,
    least - second,
    longest,
  );
  const upper = limitReturn(limit, 1);
  const lower = limitReturn(limit, -1);
  let next: number = 0;
  const span: number | undefined = spans
    .filter((one: number): boolean => least - second <= one && one <= longest)
    .sort((one: number, other: number): number => one - other)
    .find(holds);
  return span === undefined ? most : second + span;

  function holds(span: number): boolean {
    if (span === 0) return true;
    // Candidate durations rise. Each end enters both envelopes once,
    // with both values of an acceleration jump where the return continues.
    while (next < lines.length && lines[next]!.start < span) {
      const line: ILine = lines[next]!;
      if (next > 0) {
        const previous: ILine = lines[next - 1]!;
        const end = { at: previous.end, base: previous.to };
        upper.add(end);
        lower.add(end);
      }
      const begin = { at: line.start, base: line.from };
      upper.add(begin);
      lower.add(begin);
      ++next;
    }
    const gradient: number = (12 * value / span + 6 * rate) / (span * span);
    const high = upper.worst(gradient);
    const low = lower.worst(gradient);
    const { start, end, from, to } = lines[next - 1]!;
    const last: number = span === end
      ? to
      : from + (to - from) * ((span - start) / (end - start));
    return fits(high.base, high.at / span) &&
      fits(low.base, low.at / span) &&
      fits(last, 1);

    function fits(base: number, share: number): boolean {
      const [ofValue, ofRate]: readonly [number, number] = [
        (value * (12 * share - 6)) / (span * span),
        (rate * (6 * share - 4)) / span,
      ];
      return Math.abs(base + ofValue + ofRate) <=
        allowed(base) + ROUNDING * (Math.abs(base) +
        Math.abs(ofValue) +
        Math.abs(ofRate));
    }
  }
}

/** The course between two of its knots. */
interface ILine {
  /** Seconds behind the begin of the way back. */
  readonly start: number;
  readonly end: number;

  /** Its acceleration at both ends, from within, units per square second. */
  readonly from: number;
  readonly to: number;
}

/** A root fulfils its equation within the rounding of the few operations behind it. */
const ROUNDING: number = 64 * Number.EPSILON;
