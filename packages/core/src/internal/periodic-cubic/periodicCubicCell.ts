import type { IOutwardInterval } from "../outward-interval/IOutwardInterval";
import { addOutwardIntervals } from "../outward-interval/addOutwardIntervals";
import { divideOutwardIntervals } from "../outward-interval/divideOutwardIntervals";
import { encloseOutwardInterval } from "../outward-interval/encloseOutwardInterval";
import { multiplyOutwardIntervals } from "../outward-interval/multiplyOutwardIntervals";
import { pointOutwardInterval } from "../outward-interval/pointOutwardInterval";
import { subtractOutwardIntervals } from "../outward-interval/subtractOutwardIntervals";

/**
 * Enclose every rounded t the modulo/divide/floor cell `j` can use.
 *
 * With q=RN(x/h), |q-x/h| <= u|x/h|+eta and 0<=x<2pi. For j<m-1, j<=q<j+1;
 * the clamped last cell only needs q>=j. These are inverted outward before
 * subtracting the literal RN(j*h), covering boundary rounding.
 */
export function periodicCubicCell(
  j: number,
  m: number,
  h: number,
): IOutwardInterval {
  const u: IOutwardInterval = pointOutwardInterval(Number.EPSILON / 2);
  const eta: IOutwardInterval = pointOutwardInterval(Number.MIN_VALUE);
  const lower: IOutwardInterval = divideOutwardIntervals(
    multiplyOutwardIntervals(
      pointOutwardInterval(h),
      subtractOutwardIntervals(pointOutwardInterval(j), eta),
    ),
    addOutwardIntervals(pointOutwardInterval(1), u),
  );
  const upper: IOutwardInterval = divideOutwardIntervals(
    multiplyOutwardIntervals(
      pointOutwardInterval(h),
      addOutwardIntervals(pointOutwardInterval(j + 1), eta),
    ),
    subtractOutwardIntervals(pointOutwardInterval(1), u),
  );
  const x: IOutwardInterval = encloseOutwardInterval(
    Math.max(0, lower[0]),
    j === m - 1 ? 2 * Math.PI : Math.min(2 * Math.PI, upper[1]),
  );
  return subtractOutwardIntervals(x, pointOutwardInterval(j * h));
}
