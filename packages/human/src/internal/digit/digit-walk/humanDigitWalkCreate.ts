import type {
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanDigitWalkDefine } from "./humanDigitWalkDefine";

/**
 * Build and loft the digit.
 *
 * @param input The centres, the laws and the tip.
 * @returns The part, its loft and the diagnostics.
 */
export function humanDigitWalkCreate(
  input: IAutoMovieHumanDigitWalk.IInput,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanDigitWalkDefine(input));
}
