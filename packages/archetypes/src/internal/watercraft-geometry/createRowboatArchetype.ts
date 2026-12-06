import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRowboat } from "../../vehicles/AutoMovieArchetypeRowboat";
import { buildBoatConstruction } from "./buildBoatConstruction";
import { outfitRowboatHull } from "./outfitRowboatHull";

/** Build a fixed-seat rowboat with its rowing station and oars. */
export function createRowboatArchetype(
  params: AutoMovieArchetypeRowboat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRowboat.Affordance,
  AutoMovieArchetypeRowboat.Dimension
> {
  return buildBoatConstruction("rowboat", params, seed, outfitRowboatHull);
}
