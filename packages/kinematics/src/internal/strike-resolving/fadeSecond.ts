import { AutoMovieGeometryPolynomialRootsOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";

import { curveKnots } from "../least-work/curveKnots";
import { curveState } from "../motion-measuring/curveState";

/**
 * Find the first second at which a rate that a coordinate gained at once can have run out within its limit of
 * acceleration.
 *
 * The gain `g` runs out as one cubic. Over `T` seconds that takes `g (6 d / T - 4) / T` at `d` seconds behind its
 * begin, from `-4 g / T` to `2 g / T`. The movement below adds its own acceleration, which like this one is
 * straight between two knots. So the limit holds everywhere when it holds at the begin, at each knot and at the end,
 * and each of these is a quadratic equation for `T`. The least `T` that keeps the limit is either the first one that
 * is allowed, the place of a knot or a root of such an equation. Where the movement alone passes the limit, its own
 * acceleration there takes the place of it.
 *
 * @param curve The movement below the gain, or `null` where it stands.
 * @param gain Units per second that are gained.
 * @param limit Greatest acceleration, units per square second.
 * @param least The first second at which it may end.
 * @param most The last second at which it may end, and the answer where the limit asks for more.
 */
export function fadeSecond(
  curve: IAutoMovieStagedCurve | null,
  second: number,
  gain: number,
  limit: number,
  least: number,
  most: number,
): number {
  const { quadraticRoots } = AutoMovieGeometryPolynomialRootsOperations;
  // Seen along the gain, so that it is above 0.
  const size: number = Math.abs(gain);
  const below = (at: number, side: AutoMovieCompilerSide): number =>
    curve === null ? 0 : Math.sign(gain) * curveState(curve, at, side)[2][0]!;
  const allowed = (base: number): number => Math.max(limit, Math.abs(base));
  const knots: readonly number[] = curve === null ? [] : curveKnots(curve).filter((knot: number): boolean => second < knot && knot < most);
  const lines: readonly ILine[] = [second, ...knots].map((start: number, index: number): ILine => {
    const end: number = knots[index] ?? most;
    return { start: start - second, end: end - second, from: below(start, "right"), to: below(end, "left") };
  });

  const spans: number[] = [least - second, most - second];
  const begin: number = lines[0]!.from;
  if (allowed(begin) + begin > 0) spans.push((4 * size) / (allowed(begin) + begin));
  for (const { start, end, from, to } of lines) {
    // It ends within this line, whose acceleration at `T` is `origin + slope T`.
    const slope: number = (to - from) / (end - start);
    const origin: number = from - slope * start;
    spans.push(start, ...quadraticRoots(slope, origin - limit, 2 * size), ...quadraticRoots(slope, origin, size));
    for (const [at, base] of [[start, from], [end, to]] as const)
      if (at > 0)
        for (const bound of [allowed(base), -allowed(base)]) spans.push(...quadraticRoots(base - bound, -4 * size, 6 * size * at));
  }
  const span: number | undefined = spans
    .filter((one: number): boolean => least - second <= one && one <= most - second)
    .sort((one: number, other: number): number => one - other)
    .find(holds);
  return span === undefined ? most : second + span;

  function holds(span: number): boolean {
    return lines.every(({ start, end, from, to }: ILine): boolean => {
      if (start >= span) return true;
      const last: number = Math.min(end, span);
      const until: number = from + ((to - from) * (last - start)) / (end - start);
      return fits(from, start / span) && fits(until, last / span);
    });

    function fits(base: number, share: number): boolean {
      return Math.abs(base + (size * (6 * share - 4)) / span) <= allowed(base) * ROUNDING;
    }
  }
}

/** The movement below between two of its knots, seen along the gain. */
interface ILine {
  /** Seconds behind the begin of the gain. */
  readonly start: number;
  readonly end: number;

  /** Its acceleration at both ends, from within, units per square second. */
  readonly from: number;
  readonly to: number;
}

/** A root fulfils its equation within the rounding of the few operations behind it. */
const ROUNDING: number = 1 + 64 * Number.EPSILON;
