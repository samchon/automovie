import { adjacentFloat64 } from "../../binary64/binary64Operations";

/** Round a product of nonnegative bounds outward, including underflow. */
export function boundPositiveProduct64(a: number, b: number, upper: boolean): number {
  if (a === 0 || b === 0) return 0;
  const product: number = a * b;
  // A finite product can overflow before widening.
  if (product === Infinity) return upper ? Infinity : Number.MAX_VALUE;
  if (a === 1 || b === 1) return product;
  // Exact binary shifts preserve an inclusive threshold, except on underflow.
  if ((b === 0.5 || b === 0.25 || b === 0.125) && product / b === a) return product;
  if (upper && product === Number.MAX_VALUE) return Infinity;
  if (!upper && product === 0) return 0;
  return adjacentFloat64(product, upper);
}
