import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartTrolley } from "./buildCartTrolley";

import type { AutoMovieArchetypeShoppingTrolley } from "../../vehicles/AutoMovieArchetypeShoppingTrolley";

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
