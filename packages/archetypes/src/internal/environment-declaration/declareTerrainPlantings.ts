import type {
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { TREE_KINDS } from "../vegetation-geometry/TREE_KINDS";
import { createTreeArchetype } from "../vegetation-geometry/createTreeArchetype";

/**
 * The tree disks and woods of a terrain recipe.
 *
 * A disk states no spacing, so its white oaks stand at least one trunk apart.
 *
 * @param recipe The recipe.
 * @param seed Draws each species.
 */
export function declareTerrainPlantings(
  { trees, woods }: IAutoMovieTerrainRecipe,
  seed: number,
): IAutoMovieEnvironmentPlanting[] {
  return [
    ...Object.entries(trees ?? {}).map(
      ([id, { center, radius, count, scale }]): IAutoMovieEnvironmentPlanting => {
        const oak: IAutoMovieEnvironmentSpecies = declareSpecies(
          "whiteOak",
          1,
          scale ?? 1,
          deriveArchetypeSeed(seed, "trees", id),
        );
        return {
          id: `trees/${id}`,
          area: { type: "disk", center, radius },
          spacing: 2 * oak.stem,
          count,
          species: [oak],
        };
      },
    ),
    ...Object.entries(woods ?? {}).map(
      ([id, wood]): IAutoMovieEnvironmentPlanting => {
        const weights = wood.species ?? { whiteOak: 1 };
        return {
          id: `woods/${id}`,
          area: { type: "polygon", vertices: wood.outline },
          spacing: wood.spacing,
          ...(wood.count === undefined ? {} : { count: wood.count }),
          species: TREE_KINDS.flatMap((kind): IAutoMovieEnvironmentSpecies[] => {
            const weight: number | undefined = weights[kind];
            return weight === undefined
              ? []
              : [
                  declareSpecies(
                    kind,
                    weight,
                    wood.scale ?? 1,
                    deriveArchetypeSeed(seed, "woods", id, kind),
                  ),
                ];
          }),
        };
      },
    ),
  ];
}

/** A tree of the archetypes, its stem as wide as its trunk at breast height. */
function declareSpecies(
  kind: AutoMovieArchetypeTree.Kind,
  weight: number,
  scale: number,
  seed: number,
): IAutoMovieEnvironmentSpecies {
  const model = requireStockArchetype(createTreeArchetype({ kind }, seed));
  return {
    id: kind,
    model: { type: "compiled", model },
    weight,
    stem: (model.dimensions.dbh! * scale) / 2,
    scale,
  };
}
