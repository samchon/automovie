/**
 * Shared binary64 operations.
 *
 * @module
 */
export {
  fastTwoSumResidual,
  intervalProductLower,
  intervalProductUpper,
  lowerDiv,
  lowerProduct,
  lowerSum,
  roundSeparationCoordinate,
  signedProductLower,
  signedProductUpper,
  upperDiv,
  upperProduct,
  upperSum,
} from "../internal/binary64/directedOperations";
export { powBinary64 } from "../internal/binary64/binary64Operations/powBinary64";
export { roundDyadicQuotient } from "../internal/binary64/binary64Operations/roundDyadicQuotient";
export { writeSineCosine } from "../internal/binary64/binary64Operations/writeSineCosine";
export { binary64SumProductsSign } from "../internal/binary64/binary64SumProductsSign";
export { finiteBinary64Grid } from "../internal/binary64/finiteBinary64Grid";
export { incircle } from "../internal/binary64/incircle";
export { insphere } from "../internal/binary64/insphere";
export { orient2d } from "../internal/binary64/orient2d";
export { orient3d } from "../internal/binary64/orient3d";
export { integerSqrt } from "../internal/exact-polynomials/motionKeyFraction/integerSqrt";
