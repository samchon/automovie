import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { AutoMovieArchetypeDressing as Dressing } from "../../models/garment/AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";

/**
 * A fitted sports set on the skin: the chosen lower and upper garment in one
 * colour, requesting coverage only for the selected garments.
 */
export function declareUnderwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Underwear.IParams,
  underwear: IAutoMovieHumanUnderwear,
): Underwear.ISet {
  const { bottom, top, color } = underwear;
  const { support, spacing, passages, uses, ...draft } = params;
  const { density, ...fabric } = support.fabric;
  const layers: Underwear.ILayer[] = [bottom, top].flatMap((name) =>
    name === "none"
      ? []
      : [
          Dressing.layer({
            id: name,
            location,
            color,
            garment: G.draft(location, {
              id: name,
              density,
              fabric,
              spacing,
              parts: [Underwear.block(name, draft)],
            }),
            ...support,
            ...uses?.[name],
            passages: passages?.[name],
          }),
        ],
  );
  const chosen = new Set<string>(layers.map(({ id }) => id));
  return {
    layers,
    coverage: {
      ...Underwear.COVERAGE,
      regions: Underwear.COVERAGE.regions.filter((region) =>
        region.by.some((layer) => chosen.has(layer)),
      ),
    },
  };
}
