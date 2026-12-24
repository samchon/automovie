import { powBinary64 as internalPowBinary64 } from "../internal/binary64/binary64Operations/powBinary64";
import { roundDyadicQuotient as internalRoundDyadicQuotient } from "../internal/binary64/binary64Operations/roundDyadicQuotient";
import { binary64SumProductsSign as internalBinary64SumProductsSign } from "../internal/binary64/binary64SumProductsSign";
import { finiteBinary64Grid as internalFiniteBinary64Grid } from "../internal/binary64/finiteBinary64Grid";
import { incircle as internalIncircle } from "../internal/binary64/incircle";
import { insphere as internalInsphere } from "../internal/binary64/insphere";
import { orient2d as internalOrient2d } from "../internal/binary64/orient2d";
import { orient3d as internalOrient3d } from "../internal/binary64/orient3d";
import { integerSqrt as internalIntegerSqrt } from "../internal/exact-polynomials/motionKeyFraction/integerSqrt";

/** Shared binary64 operations. */
export namespace AutoMovieGeometryBinary64Operations {
  export const binary64SumProductsSign = internalBinary64SumProductsSign;
  export const finiteBinary64Grid = internalFiniteBinary64Grid;
  /**
   * Exact adaptive-precision 2D incircle predicate (`> 0` inside CCW `(a,b,c)`).
   *
   * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
   * `src/incircle.js:1-340`.
   */
  export const incircle = internalIncircle;
  /**
   * Exact adaptive-precision 3D insphere predicate (`> 0` inside when `orient3d > 0`).
   *
   * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
   * `src/insphere.js:1-270`.
   */
  export const insphere = internalInsphere;
  export const integerSqrt = internalIntegerSqrt;
  /**
   * Exact adaptive-precision 2D orientation predicate (`> 0` CCW).
   *
   * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
   * `src/orient2d.js:1-63`.
   */
  export const orient2d = internalOrient2d;
  /**
   * Exact adaptive-precision 3D orientation predicate (`det([a-d, b-d, c-d])`).
   *
   * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
   * `src/orient3d.js:1-220`.
   */
  export const orient3d = internalOrient3d;
  export const powBinary64 = internalPowBinary64;
  export const roundDyadicQuotient = internalRoundDyadicQuotient;
}
