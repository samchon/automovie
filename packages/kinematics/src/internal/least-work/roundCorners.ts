import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";
import type { ICurveKnot } from "./ICurveKnot";
import { chainCurves } from "./chainCurves";
import { knotCurve } from "./knotCurve";
import { readKnot } from "./readKnot";

/**
 * Round each corner of one number, so that its rate has no jump.
 *
 * One cubic replaces what lies as many seconds before the corner as behind it, with the
 * value and the rate of the curve at both ends. Between two lines it misses the corner by a
 * quarter of the jump times those seconds, so they are chosen for half the tolerance. They
 * reach at most half way to the next knot.
 */
export function roundCorners(
  curve: IAutoMovieStagedCurve,
  tolerance: number,
  bridges?: ReadonlyMap<number, number>,
): IAutoMovieStagedCurve {
  const { times } = curve;
  const strips: IAutoMovieStagedCurve[] = [];
  let from: number = times[0]!;
  for (let knot: number = 1; knot < times.length - 1; ++knot) {
    const second: number = times[knot]!;
    // The short chord between two neighbours of one crossing has no
    // writable midpoint. Round the two outer rates in a single piece.
    const bridge = bridges?.get(second);
    const last = bridge === times[knot + 1] && knot + 2 < times.length ? knot + 1 : knot;
    const until = times[last]!;
    const [before, after]: readonly [number, number] = [
      readKnot(curve, second, "left").rate[0]!,
      readKnot(curve, until, "right").rate[0]!,
    ];
    const chord = last === knot ? before : readKnot(curve, second, "right").rate[0]!;
    const jump: number = Math.max(Math.abs(after - before), Math.abs(chord - before), Math.abs(chord - after));
    if (jump <= ROUNDING * Math.max(Math.abs(before), Math.abs(after)))
      continue;
    const reach: number = Math.min(
      (2 * tolerance) / jump,
      (second - times[knot - 1]!) / 2,
      (times[last + 1]! - until) / 2,
    );
    // Both sides need a distinct writable second for the rounding cubic.
    if (until - second > reach || second - reach >= second || until + reach <= until ||
      second - reach < from || until + reach > times[last + 1]!) continue;
    knot = last;
    const [begin, end]: readonly [ICurveKnot, ICurveKnot] = [
      readKnot(curve, second - reach, "right"),
      readKnot(curve, until + reach, "left"),
    ];
    if (begin.second > from)
      strips.push(coverTime(curve, { start: from, end: begin.second }));
    strips.push(knotCurve(curve.kind, [begin, end]));
    from = end.second;
  }
  if (times.at(-1)! > from)
    strips.push(coverTime(curve, { start: from, end: times.at(-1)! }));
  return chainCurves(strips);
}

/** Share of the greatest rate below which a jump of it is the rounding of its two sides. */
const ROUNDING: number = 1e-9;
