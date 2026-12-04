import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { baskets } from "./ScenicContainerConstruction";

import { AutoMovieArchetypeScenicBasket } from "../../props/AutoMovieArchetypeScenicBasket";

/** Build a coil or fish basket with its lower face at model Y zero. */
export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeScenicBasket.Affordance,
  AutoMovieArchetypeScenicBasket.Dimension
> {
  return baskets(params.kind, params, seed);
}
