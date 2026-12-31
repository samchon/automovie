import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import type { prepareWaterWaves } from "./prepareWaterWaves";

type Point = Readonly<Record<"x" | "y" | "z", IMotionKeyFraction>>;

/**
 * Enclose the maximum depth over one clipped linear support. The inverse
 * of a displacement with derivative norm q < 1 expands distances by at
 * most 1/(1-q). The field's slope includes that factor. A sample supplies
 * a lower witness and bounds its entire interval only after adding the
 * possible change in surface height and subtracting the lowest support.
 */
export function displacedWaterDepth(
  a: Point, b: Point, field: prepareWaterWaves.IField, second: number, base: number,
): number | UnresolvedWaterDepth {
  const { crest, slope, error: readError } = field.bounds();
  const low = compareMotionKeyFractions(a.y, b.y) <= 0 ? a.y : b.y;
  const offset = subtractMotionKeyFractions(toMotionKeyFraction(base), low);
  const ceiling = roundMotionKeyFraction(addMotionKeyFractions(offset, crest), 1);
  if (ceiling <= 0) return 0;
  let lower = Math.max(0, roundMotionKeyFraction(subtractMotionKeyFractions(offset, crest), -1));
  if (slope === Infinity) return new UnresolvedWaterDepth(lower, ceiling);
  const ax = roundMotionKeyFraction(a.x), az = roundMotionKeyFraction(a.z), ay = roundMotionKeyFraction(a.y);
  const bx = roundMotionKeyFraction(b.x), bz = roundMotionKeyFraction(b.z), by = roundMotionKeyFraction(b.y);
  const up = (v: number) => Math.abs(v) < Number.MAX_VALUE ? adjacentFloat64(v, true) : Infinity;
  const down = (v: number) => Math.abs(v) < Number.MAX_VALUE ? adjacentFloat64(v, false) : -Infinity;
  // Endpoint rounding, difference, scale and translation in a linear interpolation.
  const rounding = (x: number, y: number) =>
    up(8 * Number.EPSILON * (Math.abs(x) + Math.abs(y)) + 8 * Number.MIN_VALUE);
  const horizontal = up(rounding(ax, bx) + rounding(az, bz));
  const vertical = rounding(ay, by);
  // Endpoints beyond binary64 round to infinity, whose differences are undefined.
  if (horizontal === Infinity || vertical === Infinity)
    return new UnresolvedWaterDepth(lower, ceiling);
  const dx = bx - ax, dz = bz - az, dy = by - ay;
  const travel = up(up(Math.abs(dx)) + up(Math.abs(dz)));
  // The read height has the error of its law, and adding the level rounds once more.
  const error = up(readError + up(Number.EPSILON * up(Math.abs(base) + roundMotionKeyFraction(crest, 1) + readError)));
  const uncertainty = up(up(error + vertical) + up(horizontal * slope));
  if (uncertainty + travel + Math.abs(dy) === Infinity)
    return new UnresolvedWaterDepth(lower, ceiling);

  let upper = lower;
  const pending = [0, 1];
  // Refinement is optional. At exhaustion keep the upper bound for every
  // unvisited part rather than certifying the deepest measured point.
  let splits = 2 * 53;
  // Refine both halves before descending again so neither end is starved.
  for (let i = 0; i < pending.length; i += 2) {
    const lo = pending[i]!;
    const hi = pending[i + 1]!;
    const mid = (lo + hi) / 2;
    let height: number;
    try {
      height = base + field.read(ax + dx * mid, az + dz * mid, second);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return new UnresolvedWaterDepth(lower, ceiling);
    }
    const support = ay + dy * mid;
    const witness = down(down(height - uncertainty) - support);
    lower = Math.max(lower, Math.min(ceiling, witness));
    if (lower >= ceiling) return ceiling;
    const radius = up(Math.max(mid - lo, hi - mid));
    const change = up(up(slope * travel) + up(Math.abs(dy)));
    const bound = Math.min(ceiling, up(up(up(height + uncertainty) - support) + up(change * radius)));
    if (bound <= lower) continue;
    if (bound - lower <= 2 * uncertainty || mid === lo || mid === hi || splits === 0) {
      upper = Math.max(upper, bound);
    } else {
      --splits;
      pending.push(lo, mid, mid, hi);
    }
  }
  return upper > lower ? new UnresolvedWaterDepth(lower, upper) : lower;
}
