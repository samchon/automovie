import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCanoe } from "../../vehicles/AutoMovieArchetypeCanoe";
import { buildBoatConstruction } from "./buildBoatConstruction";
import { outfitCanoeHull } from "./outfitCanoeHull";

/** Build a tandem canoe with two fixed seats facing the bow. */
export function createCanoeArchetype(
  params: AutoMovieArchetypeCanoe.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCanoe.Affordance,
  AutoMovieArchetypeCanoe.Dimension
> {
  return buildBoatConstruction("canoe", params, seed, outfitCanoeHull);
}
