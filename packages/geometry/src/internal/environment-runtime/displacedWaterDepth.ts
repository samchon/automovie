import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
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
  const low = compare(a.y, b.y) <= 0 ? a.y : b.y;
  const offset = subtract(exact(base), low);
  const ceiling = round(add(offset, field.crest), 1);
  if (ceiling <= 0) return 0;
  let lower = Math.max(0, round(subtract(offset, field.crest), -1));
  if (!Number.isFinite(field.slope)) return new UnresolvedWaterDepth(lower, ceiling);
  const ax = round(a.x), az = round(a.z), ay = round(a.y);
  const bx = round(b.x), bz = round(b.z), by = round(b.y);
  const dx = bx - ax, dz = bz - az, dy = by - ay;
  const up = (v: number) => Math.abs(v) < Number.MAX_VALUE ? adjacentFloat64(v, true) : Infinity;
  const down = (v: number) => Math.abs(v) < Number.MAX_VALUE ? adjacentFloat64(v, false) : -Infinity;
  // Endpoint rounding, difference, scale and translation in a linear interpolation.
  const rounding = (x: number, y: number) =>
    up(8 * Number.EPSILON * (Math.abs(x) + Math.abs(y)) + 8 * Number.MIN_VALUE);
  const horizontal = up(rounding(ax, bx) + rounding(az, bz));
  const vertical = rounding(ay, by);
  const travel = up(up(Math.abs(dx)) + up(Math.abs(dz)));
  const error = up(5e-5 * round(field.crest, 1));
  const uncertainty = up(up(error + vertical) + up(horizontal * field.slope));
  if (!Number.isFinite(uncertainty + travel + Math.abs(dy)))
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
      height = field.read(ax + dx * mid, az + dz * mid, second, base);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return new UnresolvedWaterDepth(lower, ceiling);
    }
    const support = ay + dy * mid;
    const witness = down(down(height - uncertainty) - support);
    lower = Math.max(lower, Math.min(ceiling, witness));
    if (lower >= ceiling) return ceiling;
    const radius = up(Math.max(mid - lo, hi - mid));
    const change = up(up(field.slope * travel) + up(Math.abs(dy)));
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
