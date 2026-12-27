import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_LIP_EPIDERMIS } from "./HUMAN_LIP_EPIDERMIS";
import { HUMAN_LIP_MEASURES } from "./HUMAN_LIP_MEASURES";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import { HUMAN_SKIN_TISSUE } from "./HUMAN_SKIN_TISSUE";
import type { IHumanLipGroup } from "./IHumanLipGroup";
import { fitHumanPigment } from "./fitHumanPigment";

/**
 * Pigments of every group of `HUMAN_LIP_MEASURES`, in its order.
 *
 * This writes the table `HUMAN_LIP_GROUPS`. Run it anew when a measured colour or the law of
 * the reflectance changes.
 */
export function fitHumanLipGroups(): IHumanLipGroup[] {
  const epidermisMm: number = HUMAN_SKIN_TISSUE.epidermisMm *
    HUMAN_LIP_EPIDERMIS;
  return HUMAN_LIP_MEASURES.map((
    { lip: [lightness, chroma, hue], skin }: (typeof HUMAN_LIP_MEASURES)[number],
  ): IHumanLipGroup => {
    const turn: number = (hue * Math.PI) / 180;
    return {
      lip: fitHumanPigment(
        [lightness, chroma * AutoMovieGeometryMath.cos(turn), chroma * AutoMovieGeometryMath.sin(turn)],
        REFERENCE_EUMELANIN,
        0,
        epidermisMm,
      ),
      skin: fitHumanPigment(skin, REFERENCE_EUMELANIN, HUMAN_SKIN_SURFACE.reflection),
    };
  });
}

/** Physiological eumelanin share of the measured reference populations (Donner and Jensen 2006). */
const REFERENCE_EUMELANIN: number = 0.7;
