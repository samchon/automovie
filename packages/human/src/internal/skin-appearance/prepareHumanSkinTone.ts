import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import type { HumanSkinPigments } from "./HumanSkinPigments";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinTissue } from "./IHumanSkinTissue";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { changeHumanSkinPigment } from "./changeHumanSkinPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { resolveHumanSkinTissue } from "./resolveHumanSkinTissue";

/**
 * Evaluate the ordinary and regional albedo of one admitted pigmentation: the pigments of a
 * region follow from the person's, its colour from the pigments, and its reflectance scales
 * that colour. A regional blood fraction is capped at the public maximum. The iris is
 * not read here.
 *
 * @param pigmentation The admitted pigments, with the layers and the blood of the person.
 * @param change A mark that covers the whole skin, or omitted for none. It
 *   changes the pigments that each region has already, so skin which loses its
 *   melanin takes one colour in a palm and on an arm.
 * @param table The regions.
 */
export function prepareHumanSkinTone(
  pigmentation: HumanSkinPigments,
  change?: IHumanSkinPigmentChange,
  table: readonly IHumanSkinRegion[] = HUMAN_SKIN_REGIONS,
): IHumanSkinTone {
  const tissue: IHumanSkinTissue = resolveHumanSkinTissue(pigmentation);
  function colour(
    { pigment, reflectance }: Pick<IHumanSkinRegion, "pigment" | "reflectance">,
  ): IHumanSkinReflectance {
    const own: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> =
      typeof pigment === "function"
        ? pigment(pigmentation)
        : {
            melanin: pigmentation.melanin * pigment.melanin,
            haemoglobin: pigmentation.haemoglobin * pigment.haemoglobin,
          };
    const held: Parameters<typeof changeHumanSkinPigment>[0] = {
      melanin: own.melanin,
      eumelaninShare: pigmentation.eumelaninShare,
      haemoglobin: Math.min(HUMAN_PIGMENT_RANGES.haemoglobin[1], own.haemoglobin),
    };
    const { melanin, eumelaninShare, haemoglobin }: typeof held =
      change === undefined ? held : changeHumanSkinPigment(held, change);
    const thickness: number = typeof pigment === "function" ? 1 : pigment.epidermis ?? 1;
    const { rgb, clipped }: IHumanSkinReflectance = humanSkinReflectance(
      melanin,
      eumelaninShare,
      haemoglobin,
      { ...tissue, epidermisMm: tissue.epidermisMm * thickness },
    );
    return reflectance === undefined
      ? { rgb, clipped }
      : { rgb: [rgb[0] * reflectance[0], rgb[1] * reflectance[1], rgb[2] * reflectance[2]], clipped };
  }
  return {
    skin: colour({ pigment: { melanin: 1, haemoglobin: 1 } }),
    regions: Object.fromEntries(table.map((region: IHumanSkinRegion): [string, IHumanSkinReflectance] =>
      [region.name, colour(region)])),
  };
}
