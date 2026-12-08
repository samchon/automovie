import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import { HUMAN_NAIL_PLATE_LENGTH_SHARE } from "./HUMAN_NAIL_PLATE_LENGTH_SHARE";
import { HUMAN_NAIL_PLATE_LIFT_SHARE } from "./HUMAN_NAIL_PLATE_LIFT_SHARE";
import { HUMAN_NAIL_PLATE_SAG_SHARE } from "./HUMAN_NAIL_PLATE_SAG_SHARE";
import { HUMAN_NAIL_PLATE_WIDTH_SHARE } from "./HUMAN_NAIL_PLATE_WIDTH_SHARE";

/**
 * The plate's dimensions.
 *
 * @param input The plate's inputs.
 */
export function humanNailPlateSize(
  input: IAutoMovieHumanNailPlate.IInput,
): IAutoMovieHumanNailPlate.ISize {
  const length: number = HUMAN_NAIL_PLATE_LENGTH_SHARE * input.phalanx;
  const width: number = HUMAN_NAIL_PLATE_WIDTH_SHARE * input.width;
  return {
    length,
    width,
    sag: HUMAN_NAIL_PLATE_SAG_SHARE * width,
    lift: HUMAN_NAIL_PLATE_LIFT_SHARE * length,
  };
}
