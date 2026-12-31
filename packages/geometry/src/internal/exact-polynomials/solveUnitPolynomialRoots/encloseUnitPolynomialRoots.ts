import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  integerMotionKeyCoefficients,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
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
import { prepareUnitSign } from "./prepareUnitSign";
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
  // Fractions have positive denominators. When all nonzero terms agree
  // in sign, so does their sum at every positive parameter. In particular
  // the first nonzero term supplies the right-hand sign at a zero endpoint.
  let sign: number = 0;
  let first: number = 0;
  for (let i: number = 0; i < coefficients.length; ++i) {
    const numerator: bigint = coefficients[i]!.numerator;
    if (numerator === 0n) continue;
    const next: number = numerator > 0n ? 1 : -1;
    if (sign === 0) {
      sign = next;
      first = i;
    } else if (next !== sign) {
      sign = 0;
      break;
    }
  }
  if (sign !== 0)
    return { atStart: first === 0 ? sign : 0, afterStart: sign, atEnd: sign, interior: [] };
  const polynomial: bigint[] = trim(integerMotionKeyCoefficients(coefficients));
  const atStart: number = signAt(polynomial, MOTION_KEY_ZERO);
  const afterStart: number =
    atStart === 0 ? signAt(polynomial, MOTION_KEY_ZERO, 1) : atStart;
  // At one Horner's rule is an integer sum. Its ascending prefixes
  // also bound the sign inside (0, 1) by summation by parts.
  let sum = 0n;
  let opposite = false;
  for (const term of polynomial) {
    sum += term;
    if (afterStart > 0 ? sum < 0n : sum > 0n) opposite = true;
  }
  const atEnd = sum === 0n ? 0 : sum > 0n ? 1 : -1;
  if (!opposite) return { atStart, afterStart, atEnd, interior: [] };
  const interior: IGridRoot[] = [];
  function affineRoot(line: readonly bigint[]): void {
    const root: IMotionKeyFraction = makeMotionKeyFraction(-line[0]!, line[1]!);
    const time: IMotionKeyFraction = addMotionKeyFractions(epoch, multiplyMotionKeyFractions(duration, root));
    interior.push({
      start: roundMotionKeyFraction(time, -1),
      end: roundMotionKeyFraction(time, 1),
      count: 1,
      after: signAt(polynomial, root, 1),
    });
  }
  if (polynomial.length > 1) {
    const { at, squareFree } = prepareSturm(polynomial, true);
    const low: ISturmPoint = at(MOTION_KEY_ZERO);
    const high: ISturmPoint = at(MOTION_KEY_ONE);
    const total: number = openRootCount(low, high);
    if (total === 1 && squareFree.length === 2) {
      // The one root of an affine square-free part is a rational number.
      // This includes a repeated root of the original polynomial.
      affineRoot(squareFree);
    } else if (total > 0) {
      const grid: IBinary64TimeGrid = binary64TimeGrid();
      const unit: boolean =
        start === 0 && end === 1 && epoch.numerator === 0n &&
        duration.numerator === duration.denominator;
      const length: IMotionKeyFraction | null = start === 0 && epoch.numerator === 0n && !unit
        ? toMotionKeyFraction(end)
        : null;
      const local: boolean = length !== null && length.numerator === duration.numerator &&
        length.denominator === duration.denominator;
      let singleSign: ((t: number) => number) | undefined;
      function fraction(t: number): IMotionKeyFraction {
        if (unit) return toMotionKeyFraction(t);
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
        let left: bigint = a;
        let right: bigint = b;
        if (count === 1 && right - left > 1n) {
          // One distinct open root is a simple crossing of the square-free
          // part. An endpoint root needs the sign immediately to its right.
          singleSign ??= unit
            ? prepareUnitSign(squareFree)
            : local
              ? prepareUnitSign(squareFree, { duration: end, fraction })
              : (time: number): number => signAt(squareFree, fraction(time));
          const before: number = lo.root
            ? signAt(squareFree, fraction(grid.time(left)), 1)
            : singleSign(grid.time(left));
          while (right - left > 1n) {
            const middle: bigint = (left + right) >> 1n;
            const time: number = grid.time(middle);
            const sign: number = singleSign(time);
            if (sign === 0) {
              interior.push({
                start: time,
                end: time,
                count: 1,
                after: signAt(polynomial, fraction(time), 1),
              });
              return;
            }
            if (sign === before) left = middle;
            else right = middle;
          }
        }
        if (right - left === 1n) {
          const end: number = grid.time(right);
          interior.push({
            start: grid.time(left),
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
