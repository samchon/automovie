import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { LARGEST_BINADE_BINARY64 } from "./LARGEST_BINADE_BINARY64";
import { LEAST_NORMAL_BINARY64 } from "./LEAST_NORMAL_BINARY64";
import { dyadicProduct } from "./dyadicProduct";

const roundDyadicQuotient = AutoMovieGeometryBinary64Operations.roundDyadicQuotient;

/**
 * `a b / c`, for finite nonnegative `a` and `b` and finite positive `c`,
 * rounded once to the nearest double: the ordinary quotient where its
 * intermediate product and result are normal, else the exact rational of the
 * three doubles' dyadic expansions rounded to nearest, ties to even, so a
 * trajectory's graded component never loses a representable value to an
 * intermediate underflow or overflow. Ported unchanged from the archetype
 * trajectory's former mass arithmetic, so a graded leg's place keeps its bits.
 */
export function motionTrajectoryRatio(a: number, b: number, c: number): number {
  if (a === 0 || b === 0) return 0;
  const numerator: number = a * b;
  const ordinary: number = numerator / c;
  if (
    numerator >= LEAST_NORMAL_BINARY64 &&
    c >= LEAST_NORMAL_BINARY64 &&
    ordinary >= LEAST_NORMAL_BINARY64 &&
    ordinary < LARGEST_BINADE_BINARY64
  )
    return ordinary;
  return roundDyadicQuotient(dyadicProduct([a, b]), dyadicProduct([c, 1]));
}
