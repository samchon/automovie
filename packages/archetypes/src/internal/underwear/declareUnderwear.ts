import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentStretchSet,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_COVERAGE } from "./UNDERWEAR_COVERAGE";
import { declareBoxerBriefs } from "./declareBoxerBriefs";
import { declareBra } from "./declareBra";
import { declareBriefs } from "./declareBriefs";

const GARMENTS: Readonly<
  Record<
    "bra" | "briefs" | "boxerBriefs",
    (
      location: IAutoMovieCompilerLocation | undefined,
      params: Underwear.IParams,
    ) => IAutoMovieGarmentDeclaration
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
  location: IAutoMovieCompilerLocation | undefined,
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
            support: params.support,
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
