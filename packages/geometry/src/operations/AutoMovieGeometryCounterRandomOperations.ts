import { drawExponential as internalDrawExponential } from "../internal/counter-random/drawExponential";
import { drawNormal as internalDrawNormal } from "../internal/counter-random/drawNormal";
import { hashFnv1a32 as internalHashFnv1a32 } from "../internal/counter-random/hashFnv1a32";

/** Shared counter random operations. */
export namespace AutoMovieGeometryCounterRandomOperations {
  /** Inverse-CDF exponential draw `-ln(1 - u) / rate` for `u in [0, 1)`. */
  export const drawExponential = internalDrawExponential;
  /** Box-Muller standard normal pair `[z0, z1]` from uniforms `u1, u2 in (0, 1]`. */
  export const drawNormal = internalDrawNormal;
  export const hashFnv1a32 = internalHashFnv1a32;
}
