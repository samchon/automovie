import type { IAutoMovieCanonicalBoundaryPhase64 } from "@automovie/interface";

import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import type { CanonicalDyadic } from "./CanonicalDyadic";
import { admitBoundaryInterval } from "./admitBoundaryInterval";
import { admitBoundaryUnit } from "./admitBoundaryUnit";
import { decodeDyadic } from "./decodeDyadic";
import { parseDyadic } from "./parseDyadic";
import { subtractDyadic } from "./subtractDyadic";

export function local(
  start: number,
  end: number,
  q: IAutoMovieCanonicalBoundaryPhase64,
): number {
  admitBoundaryInterval(start, end);
  admitBoundaryUnit(q.value);
  const exact: CanonicalDyadic = parseDyadic(q.key);
  if (
    q.value !==
    roundDyadicQuotient(
      { significand: exact.n, exponent: exact.e },
      { significand: 1n, exponent: 0 },
    )
  )
    throw new Error("Canonical phase key and numeric value disagree");
  const numerator: CanonicalDyadic = subtractDyadic(exact, decodeDyadic(start)),
    denominator: CanonicalDyadic = subtractDyadic(
      decodeDyadic(end),
      decodeDyadic(start),
    );
  const direction: bigint = denominator.n < 0n ? -1n : 1n;
  if (
    numerator.n * direction < 0n ||
    subtractDyadic(denominator, numerator).n * direction < 0n
  )
    throw new Error("Canonical phase is outside the directed interval");
  if (numerator.n === 0n) return 0;
  if (subtractDyadic(denominator, numerator).n === 0n) return 1;
  const value: number = roundDyadicQuotient(
    { significand: numerator.n * direction, exponent: numerator.e },
    { significand: denominator.n * direction, exponent: denominator.e },
  );
  if (value <= 0 || value >= 1)
    throw new Error("Interior canonical phase inverse collapses to an endpoint");
  return value;
}
