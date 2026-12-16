import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import type { IHumanNailPlateParams } from "../../limbs/nails/IHumanNailPlateParams";
import type { IHumanNailRootMeasurement } from "../../limbs/nails/IHumanNailRootMeasurement";
import { humanNailPlateSizeWithParams } from "../../limbs/nails/humanNailPlateSizeWithParams";
import { HUMAN_NAIL_PLATE_LENGTH_SHARE } from "./HUMAN_NAIL_PLATE_LENGTH_SHARE";
import { HUMAN_NAIL_PLATE_LIFT_SHARE } from "./HUMAN_NAIL_PLATE_LIFT_SHARE";
import { HUMAN_NAIL_PLATE_SAG_SHARE } from "./HUMAN_NAIL_PLATE_SAG_SHARE";
import { HUMAN_NAIL_PLATE_WIDTH_SHARE } from "./HUMAN_NAIL_PLATE_WIDTH_SHARE";

/**
 * The plate's dimensions, delegating to the parameterized
 * `humanNailPlateSizeWithParams` builder.
 */
export function humanNailPlateSize(
  input: IAutoMovieHumanNailPlate.IInput | IHumanNailRootMeasurement,
  params: IHumanNailPlateParams = {
    lengthShare: HUMAN_NAIL_PLATE_LENGTH_SHARE,
    widthShare: HUMAN_NAIL_PLATE_WIDTH_SHARE,
    sagShare: HUMAN_NAIL_PLATE_SAG_SHARE,
    liftShare: HUMAN_NAIL_PLATE_LIFT_SHARE,
  },
): IAutoMovieHumanNailPlate.ISize {
  return humanNailPlateSizeWithParams(input, params);
}
