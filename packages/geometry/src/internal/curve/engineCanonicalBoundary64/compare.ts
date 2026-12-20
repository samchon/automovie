import type { IAutoMovieCanonicalBoundaryPhase64 } from "@automovie/interface";

import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import type { CanonicalDyadic } from "./CanonicalDyadic";
import { parseDyadic } from "./parseDyadic";
import { subtractDyadic } from "./subtractDyadic";

export function compare(
  a: IAutoMovieCanonicalBoundaryPhase64,
  b: IAutoMovieCanonicalBoundaryPhase64,
): -1 | 0 | 1 {
  const x: CanonicalDyadic = parseDyadic(a.key),
    y: CanonicalDyadic = parseDyadic(b.key);
  if (
    a.value !==
      roundDyadicQuotient(
        { significand: x.n, exponent: x.e },
        { significand: 1n, exponent: 0 },
      ) ||
    b.value !==
      roundDyadicQuotient(
        { significand: y.n, exponent: y.e },
        { significand: 1n, exponent: 0 },
      )
  )
    throw new Error("Canonical phase key and numeric value disagree");
  const difference: bigint = subtractDyadic(x, y).n;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}
