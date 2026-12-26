import type { IRatio } from "./IRatio";

/** Positive where `a` is later than `b`, zero where both are one time, negative before it. */
export function orderTime(a: IRatio, b: IRatio): bigint {
  return a.n * b.d - b.n * a.d;
}
