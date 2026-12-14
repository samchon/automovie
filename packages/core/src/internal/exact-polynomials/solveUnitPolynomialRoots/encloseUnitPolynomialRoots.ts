import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  divideMotionKeyFractions,
  integerMotionKeyCoefficients,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../motionKeyFraction";
import type { IBinary64TimeGrid } from "./IBinary64TimeGrid";
import type { IGridRoot } from "./IGridRoot";
import type { IGridRoots } from "./IGridRoots";
import type { ISturmPoint } from "./ISturmPoint";
import { binary64TimeGrid } from "./binary64TimeGrid";
import { openRootCount } from "./openRootCount";
import { prepareSturm } from "./prepareSturm";
import { signAt } from "./signAt";
import { trim } from "./trim";

/**
 * Enclose every distinct root in (0, 1) between adjacent binary64 times.
 *
 * `start` and `end` bound the times, which map to the unit parameter by `(t -
 * epoch) / duration`. A gap between adjacent times holds `count` roots strictly
 * inside it. A point enclosure is a time where the polynomial is exactly zero.
 * Signs come from the original polynomial, so square-free counting keeps
 * tangency visible.
 */
export function encloseUnitPolynomialRoots(
  coefficients: readonly IMotionKeyFraction[],
  start: number,
  end: number,
  epoch: IMotionKeyFraction,
  duration: IMotionKeyFraction,
): IGridRoots {
  const polynomial: bigint[] = trim(integerMotionKeyCoefficients(coefficients));
  const atStart: number = signAt(polynomial, MOTION_KEY_ZERO);
  const afterStart: number =
    atStart === 0 ? signAt(polynomial, MOTION_KEY_ZERO, 1) : atStart;
  const atEnd: number = signAt(polynomial, MOTION_KEY_ONE);
  const interior: IGridRoot[] = [];
  if (polynomial.length > 1) {
    const { at } = prepareSturm(polynomial, true);
    const low: ISturmPoint = at(MOTION_KEY_ZERO);
    const high: ISturmPoint = at(MOTION_KEY_ONE);
    if (openRootCount(low, high) > 0) {
      const grid: IBinary64TimeGrid = binary64TimeGrid();
      function fraction(t: number): IMotionKeyFraction {
        return divideMotionKeyFractions(
          subtractMotionKeyFractions(toMotionKeyFraction(t), epoch),
          duration,
        );
      }

      function isolate(
        a: bigint,
        b: bigint,
        lo: ISturmPoint,
        hi: ISturmPoint,
      ): void {
        const count: number = openRootCount(lo, hi);
        if (count === 0) return;
        if (b - a === 1n) {
          const end: number = grid.time(b);
          interior.push({
            start: grid.time(a),
            end,
            count,
            // Use the left side when the upper second is itself a root.
            after: signAt(polynomial, fraction(end), -1),
          });
          return;
        }
        const m: bigint = (a + b) >> 1n;
        const t: number = grid.time(m);
        const u: IMotionKeyFraction = fraction(t);
        const mid: ISturmPoint = at(u);
        isolate(a, m, lo, mid);
        if (mid.root)
          interior.push({
            start: t,
            end: t,
            count: 1,
            after: signAt(polynomial, u, 1),
          });
        isolate(m, b, mid, hi);
      }

      // Only intervals containing roots split. A degree-six polynomial thus
      // takes at most 6 * 64 splits, including across zero and subnormal times.
      isolate(grid.index(start), grid.index(end), low, high);
    }
  }
  return { atStart, afterStart, atEnd, interior };
}
