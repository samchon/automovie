import { adjacentFloat64 } from "../binary64Operations/adjacentFloat64";
import { binary64SumProductsSign } from "../binary64SumProductsSign";

/** Outward-rounded quotient `a / b` for `a >= 0`, `b > 0`. */
export function upperDiv(a: number, b: number): number {
  if (a === 0) return 0;
  if (b === 1) return a;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return Number.MIN_VALUE;
  if (raw === Number.MAX_VALUE)
    return binary64SumProductsSign([[a], [-raw, b]]) === 1 ? Infinity : raw;
  return raw === Infinity ? Infinity : adjacentFloat64(raw, true);
}
