import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWagon } from "../../vehicles/AutoMovieArchetypeWagon";
import { buildCartConstruction } from "./buildCartConstruction";
import { buildCartWagon } from "./buildCartWagon";

/** Four-wheeled wagon. */
export function createWagonArchetype(
  params: AutoMovieArchetypeWagon.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeWagon.Dimension
> {
  return buildCartConstruction("wagon", params, seed, buildCartWagon);
}
