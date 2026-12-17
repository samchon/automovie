import type {
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieModelBand,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { TREE_BANDS } from "../vegetation-geometry/TREE_BANDS";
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
        // Disks stay alike and unturned, as issue 4063 decided.
        const oak: IAutoMovieEnvironmentSpecies = declareSpecies(
          "whiteOak",
          1,
          scale ?? 1,
          0,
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
          ...(wood.lean === undefined ? {} : { lean: wood.lean }),
          species: TREE_KINDS.flatMap((kind): IAutoMovieEnvironmentSpecies[] => {
            const weight: number | undefined = weights[kind];
            return weight === undefined
              ? []
              : [
                  declareSpecies(
                    kind,
                    weight,
                    wood.scale ?? 1,
                    wood.variation ?? 1,
                    deriveArchetypeSeed(seed, "woods", id, kind),
                  ),
                ];
          }),
        };
      },
    ),
  ];
}

/**
 * A tree of the archetypes, its stem as wide as its trunk at breast height.
 *
 * With `variation` above 0, each tree turns by its own angle and draws its
 * height and its width over the model's so that its height and trunk fall in
 * its kind's {@link TREE_BANDS}, the share between them and the model's own
 * narrowed by `variation`. That share is `1 + variation * (stature - 1)` of
 * `populate` in ProcThreeTree `68fe2ed` (`src/forest/plan.js`, MIT); its
 * hand-tuned spreads are not taken, the bands' sources give the ranges.
 */
function declareSpecies(
  kind: AutoMovieArchetypeTree.Kind,
  weight: number,
  scale: number,
  variation: number,
  seed: number,
): IAutoMovieEnvironmentSpecies {
  const model = requireStockArchetype(createTreeArchetype({ kind }, seed));
  const bands = TREE_BANDS[kind];
  const species: IAutoMovieEnvironmentSpecies = {
    id: kind,
    model: { type: "compiled", model },
    weight,
    stem: (model.dimensions.dbh! * scale) / 2,
    scale,
  };
  if (variation === 0) return { ...species, turn: false };
  return {
    ...species,
    height: range(bands.height, model.dimensions.height!),
    width: range(bands.dbh, model.dimensions.dbh!),
  };

  function range(
    band: IAutoMovieModelBand,
    own: number,
  ): IAutoMovieEnvironmentSpecies.IRange {
    return {
      least: 1 + variation * (band.minimum / own - 1),
      most: 1 + variation * (band.maximum / own - 1),
    };
  }
}
