import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanDigitNailResult } from "./IHumanDigitNailResult";
import type { IHumanDigitNailsParams } from "./IHumanDigitNailsParams";
import { buildHumanDigitNail } from "./buildHumanDigitNail";

/**
 * Construct all one-side digit nails from their placed families, distal
 * segment frames, and injectable biometric/solver parameters.
 */
export function buildHumanDigitNails(
  families: readonly IAutoMovieHumanConicLoft.IFamily[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  params: IHumanDigitNailsParams,
): IHumanDigitNailResult[] {
  return families.map(
    (family: IAutoMovieHumanConicLoft.IFamily): IHumanDigitNailResult =>
      buildHumanDigitNail(family, frames, params),
  );
}
