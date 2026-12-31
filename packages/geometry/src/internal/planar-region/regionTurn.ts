import {
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionPlace } from "./IRegionPlace";

/**
 * Exact side of `point` from the line `from` to `to`: 1 left, -1 right, 0 on it.
 *
 * The rounded coordinates decide first. With `u` the rounding of a number and
 * `m` the largest coordinate, every difference of two coordinates is wrong by at
 * most `4 u m`. The determinant is then wrong by at most `8 u m s`, with `s` the
 * sum of the four differences, and `32 u u m m`. Twice that is allowed for the
 * rounding of the bound itself, and only a determinant within it is worked out
 * in fractions.
 */
export function regionTurn(
  from: IRegionPlace,
  to: IRegionPlace,
  point: IRegionPlace,
): number {
  if (point === from || point === to) return 0;
  const o = from.near;
  const p = to.near;
  const q = point.near;
  const ax: number = p.x - o.x;
  const ay: number = p.y - o.y;
  const bx: number = q.x - o.x;
  const by: number = q.y - o.y;
  const turn: number = ax * by - ay * bx;
  const slack: number =
    Number.EPSILON *
    Math.max(
      Math.abs(o.x), Math.abs(o.y),
      Math.abs(p.x), Math.abs(p.y),
      Math.abs(q.x), Math.abs(q.y),
    );
  const sum: number = Math.abs(ax) + Math.abs(ay) + Math.abs(bx) + Math.abs(by);
  if (Math.abs(turn) > 8 * slack * (sum + 2 * slack) + 8 * Number.MIN_VALUE)
    return turn > 0 ? 1 : -1;
  return compareMotionKeyFractions(
    multiplyMotionKeyFractions(
      subtractMotionKeyFractions(to.x, from.x),
      subtractMotionKeyFractions(point.y, from.y),
    ),
    multiplyMotionKeyFractions(
      subtractMotionKeyFractions(to.y, from.y),
      subtractMotionKeyFractions(point.x, from.x),
    ),
  );
}
