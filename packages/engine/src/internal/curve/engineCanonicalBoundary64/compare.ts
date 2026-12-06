import type { IAutoMovieCanonicalBoundaryPhase64 } from "@automovie/interface";

import type { CanonicalDyadic } from "./CanonicalDyadic";
import { parseDyadic } from "./parseDyadic";
import { roundDyadicQuotient } from "./roundDyadicQuotient";
import { subtractDyadic } from "./subtractDyadic";

export function compare(
  a: IAutoMovieCanonicalBoundaryPhase64,
  b: IAutoMovieCanonicalBoundaryPhase64,
): -1 | 0 | 1 {
  const x: CanonicalDyadic = parseDyadic(a.key),
    y: CanonicalDyadic = parseDyadic(b.key);
  if (
    a.value !== roundDyadicQuotient(x.n, 1n, x.e) ||
    b.value !== roundDyadicQuotient(y.n, 1n, y.e)
  )
    throw new Error("Canonical phase key and numeric value disagree");
  const difference: bigint = subtractDyadic(x, y).n;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}
