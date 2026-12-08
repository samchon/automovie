import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { HUMAN_F1_NAILS_PARAMS } from "../../../generation/f1/AutoMovieHumanF1NailsPreset";
import type { IHumanDigitNailsParams } from "../../limbs/nails/IHumanDigitNailsParams";
import { buildHumanDigitNails } from "../../limbs/nails/buildHumanDigitNails";

/**
 * The nails of one side's digits, delegating to the general parameterized
 * `buildHumanDigitNails` builder with `HUMAN_F1_NAILS_PARAMS` as the default
 * specimen preset.
 */
export function humanF1NailsAll(
  families: readonly IAutoMovieHumanConicLoft.IFamily[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  params: IHumanDigitNailsParams = HUMAN_F1_NAILS_PARAMS,
): IAutoMovieHumanF1Nails.IMade[] {
  return buildHumanDigitNails(families, frames, params);
}
