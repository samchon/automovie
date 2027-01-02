import { lowerProduct } from "./lowerProduct";
import { upperProduct } from "./upperProduct";

/** Downward-rounded product of two signed binary64 numbers. */
export function signedProductLower(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProduct(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}
