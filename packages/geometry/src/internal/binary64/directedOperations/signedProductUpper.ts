import { lowerProduct } from "./lowerProduct";
import { upperProduct } from "./upperProduct";

/** Upward-rounded product of two signed binary64 numbers. */
export function signedProductUpper(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProduct(Math.abs(a), Math.abs(b));
}
