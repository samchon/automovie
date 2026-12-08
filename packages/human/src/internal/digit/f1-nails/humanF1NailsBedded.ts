import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
} from "@automovie/interface";

import { applyHumanNailBed } from "../../limbs/nails/applyHumanNailBed";

/**
 * A digit's family with its nail's bed, delegating to the general
 * `applyHumanNailBed` builder.
 */
export function humanF1NailsBedded(
  family: IAutoMovieHumanConicLoft.IFamily,
  made: IAutoMovieHumanF1Nails.IMade,
  close: boolean = false,
): IAutoMovieHumanConicLoft.IFamily {
  return applyHumanNailBed(family, made.nail, close);
}
