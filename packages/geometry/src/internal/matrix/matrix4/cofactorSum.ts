import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/** Keep overflow visible when oppositely signed cofactor products meet. */
export function cofactorSum(
  a: number,
  b: number,
  c?: number,
  d?: number,
): number {
  // These products can overflow independently before the first addition.
  if (overflowsBinary64(a) || overflowsBinary64(b)) return Infinity;
  if (c === undefined) return a + b;
  if (overflowsBinary64(c)) return Infinity;
  if (d === undefined) return a + b + c;
  return overflowsBinary64(d) ? Infinity : a + b + c + d;
}
