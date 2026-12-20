import type { IRatio } from "./IRatio";

export function ratio(n: bigint, d: bigint): IRatio {
  let a: bigint = n < 0n ? -n : n;
  let b: bigint = d;
  while (b !== 0n) [a, b] = [b, a % b];
  return { n: n / a, d: d / a };
}
