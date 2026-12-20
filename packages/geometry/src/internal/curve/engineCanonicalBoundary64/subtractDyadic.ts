import type { CanonicalDyadic } from "./CanonicalDyadic";
import { normalizeDyadic } from "./normalizeDyadic";

export function subtractDyadic(
  a: CanonicalDyadic,
  b: CanonicalDyadic,
): CanonicalDyadic {
  // Aligning to a common power of two avoids binary64 cancellation.
  const e: number = Math.min(a.e, b.e);
  return normalizeDyadic(
    (a.n << BigInt(a.e - e)) - (b.n << BigInt(b.e - e)),
    e,
  );
}
