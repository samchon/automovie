import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { baskets } from "./ScenicContainerConstruction";

import { AutoMovieArchetypeScenicBasket } from "../../props/AutoMovieArchetypeScenicBasket";

export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeScenicBasket.Affordance,
  AutoMovieArchetypeScenicBasket.Dimension
> {
  return baskets(params.kind, params, seed);
}
