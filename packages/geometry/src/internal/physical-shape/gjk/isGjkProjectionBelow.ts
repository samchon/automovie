import { powBinary64 } from "../../binary64/binary64Operations";

const FILTER_MAX: number = powBinary64(2, 450);
const FILTER_MIN: number = powBinary64(2, -450);

/**
 * Discard a point projection only when its original directed sum cannot win.
 *
 * Use the absolute-product bound of Rump (2012), section 4, with allowances
 * for the directed operations in addition to the nearest-rounded estimate.
 * https://www.tuhh.de/ti3/paper/rump/Ru11alt.pdf
 *
 * With u = 2^-53 and M the rounded absolute-product sum, stepping each product
 * perturbs their sum by at most 3uM in the admitted range. Each of the four sum
 * operations across the two evaluations contributes at most 4uM, including
 * the directed steps. The final rounded comparison still has over 10uM of
 * slack. The lower magnitude guard absorbs subnormal product errors.
 */
export function isGjkProjectionBelow(
  x: number,
  y: number,
  z: number,
  nearest: number,
  maximum: number,
): boolean {
  const magnitude: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
  return (
    magnitude >= FILTER_MIN &&
    magnitude <= FILTER_MAX &&
    nearest + magnitude * (16 * Number.EPSILON) < maximum
  );
}
