import type { IAutoMovieEnvironmentSpecies } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { TREE_BANDS } from "../vegetation-geometry/TREE_BANDS";
import { createTreeArchetype } from "../vegetation-geometry/createTreeArchetype";

/**
 * A tree of the archetypes as a species, its trunk as wide as at breast height.
 *
 * A varied tree turns, and states its kind's {@link TREE_BANDS} as the heights
 * and trunks its plants are drawn from, with the model's own height as its
 * stature and its breast-height diameter as its trunk; the compiler narrows
 * them by the planting's variation. A tree that is not varied stands as its
 * model stands.
 */
export function declareTreeSpecies(
  { id, tree, weight, scale, varied }: AutoMovieArchetypeEnvironment.ITreeSpecies,
  seed?: number,
): IAutoMovieEnvironmentSpecies {
  const name: string = id ?? tree.kind;
  const species: IAutoMovieEnvironmentSpecies = {
    id: name,
    // The models of one planting are siblings, so each takes its species' name.
    model: createTreeArchetype({ ...tree, id: tree.id ?? name }, seed),
    ...(weight === undefined ? {} : { weight }),
    trunk: { dimension: "dbh" },
    ...(scale === undefined ? {} : { scale }),
  };
  if (!varied) return { ...species, turn: false };
  const bands = TREE_BANDS[tree.kind];
  return {
    ...species,
    turn: true,
    stature: { dimension: "height" },
    heights: { least: bands.height.minimum, most: bands.height.maximum },
    trunks: { least: bands.dbh.minimum, most: bands.dbh.maximum },
  };
}
