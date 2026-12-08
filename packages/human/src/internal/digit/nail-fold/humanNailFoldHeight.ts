import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import type { IHumanNailFoldParams } from "../../limbs/nails/IHumanNailFoldParams";
import { humanNailFoldHeightWithParams } from "../../limbs/nails/humanNailFoldHeightWithParams";
import { HUMAN_NAIL_FOLD_BAND } from "./HUMAN_NAIL_FOLD_BAND";
import { HUMAN_NAIL_FOLD_HEIGHT_SHARE } from "./HUMAN_NAIL_FOLD_HEIGHT_SHARE";

/**
 * The fold's height over the dorsal skin at a plate chart point, mm, delegating
 * to the parameterized `humanNailFoldHeightWithParams` builder.
 */
export function humanNailFoldHeight(
  size: IAutoMovieHumanNailPlate.ISize,
  u: number,
  v: number,
  params: IHumanNailFoldParams = {
    bandMm: HUMAN_NAIL_FOLD_BAND,
    heightShare: HUMAN_NAIL_FOLD_HEIGHT_SHARE,
  },
): number {
  return humanNailFoldHeightWithParams(size, u, v, params);
}
