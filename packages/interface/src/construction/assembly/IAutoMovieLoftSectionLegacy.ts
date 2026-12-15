import type { IAutoMovieLoftSectionLegacyPreparedJet } from "./IAutoMovieLoftSectionLegacyPreparedJet";
import type { IAutoMovieLoftSectionLegacyPreparedValue } from "./IAutoMovieLoftSectionLegacyPreparedValue";

/**
 * Prepared periodic spline coefficient rows used at native/basis continuation
 * boundaries.
 */
export namespace IAutoMovieLoftSectionLegacy {
  /**
   * Prepared periodic spline at a fixed station. Every coefficient row has
   * order local-u controls followed by order local-v controls. The value
   * variant has one row; the jet variant adds the first and second physical
   * station derivative rows. Preserve the arrays while readers retain them. The
   * jet reader requires the jet variant.
   */
  export type IPrepared =
    | IAutoMovieLoftSectionLegacyPreparedValue
    | IAutoMovieLoftSectionLegacyPreparedJet;
}
