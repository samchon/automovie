import type {
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import type { IHumanNailPlateParams } from "../../limbs/nails/IHumanNailPlateParams";
import { humanNailPlateSize } from "../nail-plate/humanNailPlateSize";

/**
 * Read the digit's breadth at the root of its own nail.
 */
export function humanDigitProfilePlateOf(
  input: IAutoMovieHumanDigitProfile.IInput,
  params?: IHumanNailPlateParams,
): IAutoMovieHumanNailPlate.ISize {
  return humanNailPlateSize(
    {
      phalanx: input.length - input.joints[1],
      width: (length: number): number => 2 * input.base(input.cap - length)[0],
    },
    params,
  );
}
