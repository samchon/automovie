import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { HUMAN_LIP_REFLECTANCE } from "./HUMAN_LIP_REFLECTANCE";
import { HUMAN_SHADE_REFLECTANCE } from "./HUMAN_SHADE_REFLECTANCE";
import { HUMAN_SKIN_REGION_PIGMENT } from "./HUMAN_SKIN_REGION_PIGMENT";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { humanSkinReflectance } from "./humanSkinReflectance";

/**
 * Evaluate the ordinary and regional albedo of one admitted pigmentation. The
 * vermilion scales the ordinary albedo by a measured ratio, the skin under the
 * eye by a published one, and every other region scales its pigment. A regional blood fraction is capped
 * at the public maximum of 0.32. The iris is not read here.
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
  const skin: IHumanSkinReflectance = humanSkinReflectance(
    pigmentation.melanin,
    pigmentation.eumelaninShare,
    pigmentation.haemoglobin,
  );
  function tint(ratio: readonly [number, number, number]): IHumanSkinReflectance {
    const [r, g, b]: IHumanSkinReflectance["rgb"] = skin.rgb;
    return { rgb: [r * ratio[0], g * ratio[1], b * ratio[2]], clipped: 0 };
  }
  return {
    skin,
    lip: tint(HUMAN_LIP_REFLECTANCE),
    palm: region(HUMAN_SKIN_REGION_PIGMENT.palm),
    flush: region(HUMAN_SKIN_REGION_PIGMENT.flush),
    shade: tint(HUMAN_SHADE_REFLECTANCE),
    nail: region(HUMAN_SKIN_REGION_PIGMENT.nail),
    edge: region(HUMAN_SKIN_REGION_PIGMENT.edge),
  };
}
