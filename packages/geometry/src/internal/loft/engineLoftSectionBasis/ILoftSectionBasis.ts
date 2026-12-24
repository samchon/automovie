import type { ILoftSectionBasisPreparedJet } from "./ILoftSectionBasisPreparedJet";
import type { ILoftSectionBasisPreparedValue } from "./ILoftSectionBasisPreparedValue";

/**
 * Prepared periodic spline coefficient rows used at native/basis continuation
 * boundaries.
 */
export namespace ILoftSectionBasis {
  /**
   * Prepared periodic spline at a fixed station. Every coefficient row has
   * order local-u controls followed by order local-v controls. The value
   * variant has one row; the jet variant adds the first and second physical
   * station derivative rows. Preserve the arrays while readers retain them. The
   * jet reader requires the jet variant.
   */
  export type IPrepared =
    | ILoftSectionBasisPreparedValue
    | ILoftSectionBasisPreparedJet;
}
