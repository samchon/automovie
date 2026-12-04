import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import { LENGTH_SHARE } from "./LENGTH_SHARE";
import { WIDTH_SHARE } from "./WIDTH_SHARE";
import { SAG_SHARE } from "./SAG_SHARE";
import { LIFT_SHARE } from "./LIFT_SHARE";

export function size(
  input: IAutoMovieHumanNailPlate.IInput,
): IAutoMovieHumanNailPlate.ISize {
  const length: number = LENGTH_SHARE * input.phalanx;
  const width: number = WIDTH_SHARE * input.width;
  return { length, width, sag: SAG_SHARE * width, lift: LIFT_SHARE * length };
}
