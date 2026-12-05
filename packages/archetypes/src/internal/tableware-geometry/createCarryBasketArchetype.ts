import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { basketTrayConstruction } from "./basketTrayConstruction";

import { AutoMovieArchetypeCarryBasket } from "../../props/AutoMovieArchetypeCarryBasket";

/** Build the selected carry basket with its base at model Y zero. */
export function createCarryBasketArchetype(
  params: AutoMovieArchetypeCarryBasket.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCarryBasket.Affordance,
  AutoMovieArchetypeCarryBasket.Dimension
> {
  return basketTrayConstruction(params, seed);
}
