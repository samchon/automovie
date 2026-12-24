import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_SHADE_REFLECTANCE } from "./HUMAN_SHADE_REFLECTANCE";
import { HUMAN_SKIN_REGION_PIGMENT } from "./HUMAN_SKIN_REGION_PIGMENT";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { changeHumanSkinPigment } from "./changeHumanSkinPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { pigmentHumanLips } from "./pigmentHumanLips";

/**
 * Evaluate the ordinary and regional albedo of one admitted pigmentation. The
 * vermilion takes the pigments of `pigmentHumanLips`, the skin under the eye scales the
 * ordinary albedo by a published ratio, and every other region scales its pigment. A
 * regional blood fraction is capped at the public maximum of 0.32. The iris is not read
 * here.
 *
 * @param pigmentation The admitted pigments.
 * @param change A mark that covers the whole skin, or omitted for none. It
 *   changes the pigments that each region has already, so skin which loses its
 *   melanin takes one colour in a palm and on an arm.
 */
export function prepareHumanSkinTone(
  pigmentation: Pick<IAutoMovieHumanPigmentation, "melanin" | "eumelaninShare" | "haemoglobin">,
  change?: IHumanSkinPigmentChange,
): IHumanSkinTone {
  function region(scale: IHumanSkinRegionPigment): IHumanSkinReflectance {
    return colour({
      melanin: pigmentation.melanin * scale.melanin,
      eumelaninShare: pigmentation.eumelaninShare,
      haemoglobin: Math.min(0.32, pigmentation.haemoglobin * scale.haemoglobin),
    });
  }
  function colour(own: typeof pigmentation): IHumanSkinReflectance {
    const { melanin, eumelaninShare, haemoglobin }: typeof pigmentation =
      change === undefined ? own : changeHumanSkinPigment(own, change);
    return humanSkinReflectance(melanin, eumelaninShare, haemoglobin);
  }
  const skin: IHumanSkinReflectance = region({ melanin: 1, haemoglobin: 1 });
  function tint(
    ratio: readonly [number, number, number],
  ): IHumanSkinReflectance {
    const [r, g, b]: IHumanSkinReflectance["rgb"] = skin.rgb;
    return { rgb: [r * ratio[0], g * ratio[1], b * ratio[2]], clipped: 0 };
  }
  const lips: ReturnType<typeof pigmentHumanLips> = pigmentHumanLips(
    pigmentation,
  );
  return {
    skin,
    lip: colour({
      melanin: lips.melanin,
      eumelaninShare: pigmentation.eumelaninShare,
      haemoglobin: lips.haemoglobin,
    }),
    lipResiduals: lips.residuals,
    palm: region(HUMAN_SKIN_REGION_PIGMENT.palm),
    flush: region(HUMAN_SKIN_REGION_PIGMENT.flush),
    tan: region(HUMAN_SKIN_REGION_PIGMENT.tan),
    shade: tint(HUMAN_SHADE_REFLECTANCE),
    nail: region(HUMAN_SKIN_REGION_PIGMENT.nail),
    edge: region(HUMAN_SKIN_REGION_PIGMENT.edge),
  };
}
