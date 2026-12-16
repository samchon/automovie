import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_SKIN_REGION_PIGMENT } from "./HUMAN_SKIN_REGION_PIGMENT";
import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { humanSkinReflectance } from "./humanSkinReflectance";

/**
 * Evaluate the ordinary, vermilion and palmoplantar albedo of one admitted
 * pigmentation. A regional blood fraction is capped at the public maximum
 * of 0.32. The iris is not read here.
 */
export function prepareHumanSkinTone(
  pigmentation: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin">,
): IHumanSkinTone {
  function region(scale: IHumanSkinRegionPigment): IHumanSkinReflectance {
    return humanSkinReflectance(
      pigmentation.melanin * scale.melanin,
      pigmentation.eumelaninShare,
      Math.min(0.32, pigmentation.haemoglobin * scale.haemoglobin),
    );
  }
  return {
    skin: humanSkinReflectance(
      pigmentation.melanin,
      pigmentation.eumelaninShare,
      pigmentation.haemoglobin,
    ),
    lip: region(HUMAN_SKIN_REGION_PIGMENT.lip),
    palm: region(HUMAN_SKIN_REGION_PIGMENT.palm),
  };
}
