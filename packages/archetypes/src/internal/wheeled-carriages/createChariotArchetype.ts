import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeChariot } from "../../vehicles/AutoMovieArchetypeChariot";
import { buildCartChariot } from "./buildCartChariot";
import { buildCartConstruction } from "./buildCartConstruction";

/** Two-wheeled standing chariot. */
export function createChariotArchetype(
  params: AutoMovieArchetypeChariot.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  return buildCartConstruction("chariot", params, seed, buildCartChariot);
}
