import type { IAutoMovieHumanNail } from "@automovie/interface";

import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";

/**
 * Constructed biometric nail unit paired with the digit proportion row used to
 * build it.
 */
export interface IHumanDigitNailResult {
  /** Digit biometric proportion row applied during construction. */
  readonly row: IHumanDigitNailRow;
  /** Constructed nail plate loft, bed relief, close-up strip, frame, and readings. */
  readonly nail: IAutoMovieHumanNail.INail;
}
