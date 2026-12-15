import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { HUMAN_F1_NAILS_PARAMS } from "../../../generation/f1/HUMAN_F1_NAILS_PARAMS";
import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import type { IHumanDigitNailsParams } from "../../limbs/nails/IHumanDigitNailsParams";
import { buildHumanDigitNail } from "../../limbs/nails/buildHumanDigitNail";

/**
 * One digit's nail from its placed family and the frames at the pose,
 * delegating to the general parameterized `buildHumanDigitNail` builder with
 * `HUMAN_F1_NAILS_PARAMS` as the default specimen preset.
 */
export function humanF1NailsCreate(
  family: IAutoMovieHumanConicLoft.IFamily,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  params: IHumanDigitNailsParams = HUMAN_F1_NAILS_PARAMS,
  resolver?: IHumanConicLoftResolver,
  onLoft?: () => void,
): IAutoMovieHumanF1Nails.IMade {
  return buildHumanDigitNail(family, frames, params, resolver, onLoft);
}
