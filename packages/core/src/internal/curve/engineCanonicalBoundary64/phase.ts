import type { IAutoMovieCanonicalBoundaryPhase64 } from "@automovie/interface";

import type { CanonicalDyadic } from "./CanonicalDyadic";
import { admitBoundaryInterval } from "./admitBoundaryInterval";
import { admitBoundaryUnit } from "./admitBoundaryUnit";
import { decodeDyadic } from "./decodeDyadic";
import { encodeDyadic } from "./encodeDyadic";
import { roundDyadicQuotient } from "./roundDyadicQuotient";
import { subtractDyadic } from "./subtractDyadic";

export function phase(
  start: number,
  end: number,
  t: number,
): IAutoMovieCanonicalBoundaryPhase64 {
  admitBoundaryInterval(start, end);
  admitBoundaryUnit(t);
  const a: CanonicalDyadic = decodeDyadic(start),
    b: CanonicalDyadic = decodeDyadic(end),
    fraction: CanonicalDyadic = decodeDyadic(t),
    delta: CanonicalDyadic = subtractDyadic(b, a);
  // a+t(b-a) is the affine combination with exact integer subtraction.
  const q: CanonicalDyadic = subtractDyadic(a, {
    n: -delta.n * fraction.n,
    e: delta.e + fraction.e,
  });
  return {
    value: t === 0 ? start : t === 1 ? end : roundDyadicQuotient(q.n, 1n, q.e),
    key: encodeDyadic(q),
  };
}
