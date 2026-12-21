import { binary64SumProductsSign as internalBinary64SumProductsSign } from "../internal/binary64/binary64SumProductsSign";
import { finiteBinary64Grid as internalFiniteBinary64Grid } from "../internal/binary64/finiteBinary64Grid";
import { powBinary64 as internalPowBinary64 } from "../internal/binary64/binary64Operations/powBinary64";
import { roundDyadicQuotient as internalRoundDyadicQuotient } from "../internal/binary64/binary64Operations/roundDyadicQuotient";
import { integerSqrt as internalIntegerSqrt } from "../internal/exact-polynomials/motionKeyFraction/integerSqrt";

/** Shared binary64 operations. */
export namespace AutoMovieGeometryBinary64Operations {
  export const binary64SumProductsSign = internalBinary64SumProductsSign;
  export const finiteBinary64Grid = internalFiniteBinary64Grid;
  export const integerSqrt = internalIntegerSqrt;
  export const powBinary64 = internalPowBinary64;
  export const roundDyadicQuotient = internalRoundDyadicQuotient;
}
