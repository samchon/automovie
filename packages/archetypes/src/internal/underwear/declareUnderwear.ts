import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentStretchSet,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { BRUCE_BLOCK } from "./BRUCE_BLOCK";
import { UNDERWEAR_COVERAGE } from "./UNDERWEAR_COVERAGE";
import { declareBoxerBriefs } from "./declareBoxerBriefs";
import { declareBra } from "./declareBra";
import { declareBriefs } from "./declareBriefs";

const GARMENTS: Readonly<
  Record<
    "bra" | "briefs" | "boxerBriefs",
    (location: IAutoMovieCompilerLocation, params: Underwear.IParams) => IAutoMovieGarmentDeclaration
  >
> = {
  bra: declareBra,
  briefs: declareBriefs,
  boxerBriefs: declareBoxerBriefs,
};

/**
 * A fitted sports set on the skin: the chosen lower and upper garment in one
 * colour, with the chest and the pelvis it has to cover. A garment that is not
 * chosen leaves its region uncovered.
 */
export function declareUnderwear(
  location: IAutoMovieCompilerLocation,
  params: Underwear.IParams,
  underwear: IAutoMovieHumanUnderwear,
): IAutoMovieGarmentStretchSet {
  const { bottom, top, color } = underwear;
  const layers = [bottom, top].flatMap((name) =>
    name === "none"
      ? []
      : [
          {
            name,
            color,
            garment: GARMENTS[name](location, params),
            support: name === "boxerBriefs" ? boxerSupport(params) : params.support,
          },
        ],
  );
  const chosen = new Set<string>(layers.map(({ name }) => name));
  return {
    layers,
    coverage: {
      ...UNDERWEAR_COVERAGE,
      regions: UNDERWEAR_COVERAGE.regions.filter((region) =>
        region.by.some((layer) => chosen.has(layer)),
      ),
    },
  };
}

/**
 * The Bruce waistband sits one rise above the high hip. Holding it at the
 * anatomical waist instead pulls the gusset up through the wearer.
 */
function boxerSupport({ measures, support }: Underwear.IParams): Underwear.IParams["support"] {
  const { waistToHips, waistToUpperLeg } = measures;
  const rise: number = (waistToUpperLeg - waistToHips) * BRUCE_BLOCK.rise;
  return { ...support, at: { ...support.at, y: support.at.y - waistToHips + rise } };
}
