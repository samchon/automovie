import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_COVERAGE } from "./UNDERWEAR_COVERAGE";
import { UNDERWEAR_PANELS } from "./UNDERWEAR_PANELS";

/**
 * A fitted sports set on the skin: the chosen lower and upper garment in one
 * colour, with the chest and the pelvis it has to cover. A garment that is not
 * chosen leaves its region uncovered.
 */
export function declareUnderwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Underwear.IParams,
  underwear: IAutoMovieHumanUnderwear,
): Underwear.ISet {
  const { bottom, top, color } = underwear;
  const layers: Underwear.ILayer[] = [bottom, top].flatMap((name) =>
    name === "none"
      ? []
      : [
          {
            id: name,
            location,
            color,
            garment: {
              type: "garment" as const,
              id: name,
              name,
              location,
              density: params.support.fabric.density,
              spacing: params.spacing,
              ...UNDERWEAR_PANELS[name](params),
            },
            ...params.support,
          },
        ],
  );
  const chosen = new Set<string>(layers.map(({ id }) => id));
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
