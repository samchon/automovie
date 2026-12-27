import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import type { HumanSkinPigments } from "./HumanSkinPigments";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";
import type { IHumanSkinTissue } from "./IHumanSkinTissue";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { changeHumanSkinPigment } from "./changeHumanSkinPigment";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { resolveHumanSkinTissue } from "./resolveHumanSkinTissue";

/**
 * Evaluate the ordinary and regional albedo of admitted pigmentations: the pigments of a
 * region follow from the person's, its colour from the pigments, and its reflectance scales
 * that colour. A regional blood fraction is capped at the public maximum. The iris is
 * not read here.
 *
 * The reader takes the admitted pigments, with the layers and the blood of the person, and
 * a mark that covers the whole skin, or none. The mark changes the pigments that each region
 * has already, so skin which loses its melanin takes one colour in a palm and on an arm.
 *
 * @param eumelaninShare Share of eumelanin in the melanin of every reading. The regions
 *   whose pigments follow from the person's are solved for it once.
 * @param table The regions.
 */
export function prepareHumanSkinTone(
  eumelaninShare: number,
  table: readonly IHumanSkinRegion[] = HUMAN_SKIN_REGIONS,
): (
  pigmentation: Omit<HumanSkinPigments, "eumelaninShare">,
  change?: IHumanSkinPigmentChange,
) => IHumanSkinTone {
  const regions: readonly IRegion[] = table.map(
    ({ name, pigment, reflectance }: IHumanSkinRegion): IRegion => ({
      name,
      reflectance,
      pigment: typeof pigment === "function" ? pigment(eumelaninShare) : pigment,
    }),
  );
  return (
    pigmentation: Omit<HumanSkinPigments, "eumelaninShare">,
    change?: IHumanSkinPigmentChange,
  ): IHumanSkinTone => {
    const tissue: IHumanSkinTissue = resolveHumanSkinTissue(pigmentation);
    function colour(
      { pigment, reflectance }: Omit<IRegion, "name">,
    ): IHumanSkinReflectance {
      const own: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> & {
        readonly epidermis?: number;
      } =
        typeof pigment === "function"
          ? pigment(pigmentation)
          : {
              melanin: pigmentation.melanin * pigment.melanin,
              haemoglobin: pigmentation.haemoglobin * pigment.haemoglobin,
              ...(pigment.epidermis === undefined ? {} : { epidermis: pigment.epidermis }),
            };
      const held: Parameters<typeof changeHumanSkinPigment>[0] = {
        melanin: own.melanin,
        eumelaninShare,
        haemoglobin: Math.min(
          HUMAN_PIGMENT_RANGES.haemoglobin[1],
          own.haemoglobin,
        ),
      };
      const settled: typeof held =
        change === undefined ? held : changeHumanSkinPigment(held, change);
      const thickness: number = own.epidermis ?? 1;
      const { rgb, clipped }: IHumanSkinReflectance = humanSkinReflectance(
        settled.melanin,
        settled.eumelaninShare,
        settled.haemoglobin,
        { ...tissue, epidermisMm: tissue.epidermisMm * thickness },
      );
      return reflectance === undefined
        ? { rgb, clipped }
        : {
            rgb: [
              rgb[0] * reflectance[0],
              rgb[1] * reflectance[1],
              rgb[2] * reflectance[2],
            ],
            clipped,
          };
    }
    return {
      skin: colour({ pigment: { melanin: 1, haemoglobin: 1 }, reflectance: undefined }),
      regions: Object.fromEntries(regions.map((
        region: IRegion,
      ): [string, IHumanSkinReflectance] =>
        [region.name, colour(region)])),
    };
  };
}

/** A region with its pigments prepared for one eumelanin share. */
interface IRegion {
  readonly name: string;
  readonly reflectance: IHumanSkinRegion["reflectance"];
  readonly pigment:
    | IHumanSkinRegionPigment
    | ((
        person: Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin">,
      ) => Pick<IAutoMovieHumanPigmentation, "haemoglobin" | "melanin"> & {
        readonly epidermis?: number;
      });
}
