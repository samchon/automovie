import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypePullingBoat } from "../../vehicles/AutoMovieArchetypePullingBoat";
import { buildBoatConstruction } from "./buildBoatConstruction";
import { outfitLaunchHull } from "./outfitLaunchHull";

/** Build a pulling boat with its thwarts facing aft. */
export function createPullingBoatArchetype(
  params: AutoMovieArchetypePullingBoat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePullingBoat.Affordance,
  AutoMovieArchetypePullingBoat.Dimension
> {
  return buildBoatConstruction("launch", params, seed, outfitLaunchHull);
}
