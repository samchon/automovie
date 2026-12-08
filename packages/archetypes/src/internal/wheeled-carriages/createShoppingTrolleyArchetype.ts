import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeShoppingTrolley } from "../../vehicles/AutoMovieArchetypeShoppingTrolley";
import { buildCartConstruction } from "./buildCartConstruction";
import { buildCartTrolley } from "./buildCartTrolley";

/** Shopping trolley. */
export function createShoppingTrolleyArchetype(
  params: AutoMovieArchetypeShoppingTrolley.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShoppingTrolley.Affordance,
  AutoMovieArchetypeShoppingTrolley.Dimension
> {
  return buildCartConstruction("trolley", params, seed, buildCartTrolley);
}
