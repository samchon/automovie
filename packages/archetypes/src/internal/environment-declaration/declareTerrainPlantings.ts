import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieTerrainRecipe,
} from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { TREE_BANDS } from "../vegetation-geometry/TREE_BANDS";
import { TREE_KINDS } from "../vegetation-geometry/TREE_KINDS";
import { createTreeArchetype } from "../vegetation-geometry/createTreeArchetype";

/**
 * The tree disks and woods of a terrain recipe.
 *
 * A disk states no spacing, so the compiler stands its white oaks at least one
 * trunk apart.
 *
 * @param recipe The recipe.
 * @param seed Draws each species.
 */
export function declareTerrainPlantings(
  location: IAutoMovieCompilerLocation,
  { trees, woods }: IAutoMovieTerrainRecipe,
  seed?: number,
): IAutoMovieEnvironmentPlanting[] {
  return [
    ...Object.entries(trees ?? {}).map(
      ([id, { center, radius, count, scale }]): IAutoMovieEnvironmentPlanting => {
        const planting: string = `trees/${id}`;
        // Disks stay alike and unturned, as issue 4063 decided.
        const oak: IAutoMovieEnvironmentSpecies = declareSpecies(
          planting,
          "whiteOak",
          1,
          scale ?? 1,
          false,
          location, seed,
        );
        return {
          id: planting,
          area: { type: "disk", center, radius },
          count,
          species: [oak],
        };
      },
    ),
    ...Object.entries(woods ?? {}).map(
      ([id, wood]): IAutoMovieEnvironmentPlanting => {
        const planting: string = `woods/${id}`;
        const weights = wood.species ?? { whiteOak: 1 };
        return {
          id: planting,
          area: { type: "polygon", vertices: wood.outline },
          spacing: wood.spacing,
          ...(wood.count === undefined ? {} : { count: wood.count }),
          ...(wood.variation === undefined
            ? {}
            : { variation: wood.variation }),
          ...(wood.lean === undefined ? {} : { lean: wood.lean }),
          species: TREE_KINDS.flatMap((kind): IAutoMovieEnvironmentSpecies[] => {
            const weight: number | undefined = weights[kind];
            return weight === undefined
              ? []
              : [
                  declareSpecies(
                    planting,
                    kind,
                    weight,
                    wood.scale ?? 1,
                    wood.variation !== 0,
                    location, seed,
                  ),
                ];
          }),
        };
      },
    ),
  ];
}

/**
 * A tree of the archetypes, its trunk as wide as at breast height.
 *
 * A varied tree turns, and states its kind's {@link TREE_BANDS} as the heights
 * and trunks its plants are drawn from, with the model's own height as its
 * stature and its breast-height diameter as its trunk; the compiler narrows
 * them by the planting's variation. A tree that is not
 * varied stands as its model stands.
 */
function declareSpecies(
  planting: string,
  kind: AutoMovieArchetypeTree.Kind,
  weight: number,
  scale: number,
  varied: boolean,
  location: IAutoMovieCompilerLocation,
  seed?: number,
): IAutoMovieEnvironmentSpecies {
  const species: IAutoMovieEnvironmentSpecies = {
    id: kind,
    model: createTreeArchetype({ kind, location, id: `${planting}/${kind}` }, seed),
    weight,
    trunk: { dimension: "dbh" },
    scale,
  };
  if (!varied) return { ...species, turn: false };
  const bands = TREE_BANDS[kind];
  return {
    ...species,
    stature: { dimension: "height" },
    heights: { least: bands.height.minimum, most: bands.height.maximum },
    trunks: { least: bands.dbh.minimum, most: bands.dbh.maximum },
  };
}
