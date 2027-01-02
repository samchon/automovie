import { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { AutoMovieArchetypeDressing } from "../../../primitives/garment/AutoMovieArchetypeDressing";
import type { AutoMovieArchetypeUnderwear } from "../../../templates/garments/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_COVERAGE } from "../garments/AutoMovieArchetypeUnderwear/underwear/UNDERWEAR_COVERAGE";
import { AutoMovieArchetypeUnderwearBlock } from "../../../templates/garments/AutoMovieArchetypeUnderwearBlock";

/**
 * A fitted sports set on the skin: the chosen lower and upper garment in one
 * colour, requesting coverage only for the selected garments.
 */
export function declareUnderwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeUnderwear.IParams,
  underwear: IAutoMovieHumanUnderwear,
): AutoMovieArchetypeUnderwear.ISet {
  const { bottom, top, color } = underwear;
  const { support, spacing, passages, uses, ...draft } = params;
  const { density, ...fabric } = support.fabric;
  const layers: AutoMovieArchetypeUnderwear.ILayer[] = [bottom, top].flatMap((name) =>
    name === "none"
      ? []
      : [
          AutoMovieArchetypeDressing.layer<AutoMovieArchetypeUnderwear.ILayer>({
            id: name,
            location,
            color,
            garment: AutoMovieArchetypeGarmentDraft.draft(location, {
              id: name,
              density,
              fabric,
              spacing,
              parts: [AutoMovieArchetypeUnderwearBlock.block(name, draft)],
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
      ...UNDERWEAR_COVERAGE,
      regions: UNDERWEAR_COVERAGE.regions.filter((region) =>
        region.by.some((layer) => chosen.has(layer)),
      ),
    },
  };
}
