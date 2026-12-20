import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";
import { createCargoPodArchetype } from "./createCargoPodArchetype";
import { createMoldedCrateArchetype } from "./createMoldedCrateArchetype";
import { createPlankCofferArchetype } from "./createPlankCofferArchetype";
import { createScenicBasketArchetype } from "./createScenicBasketArchetype";

/**
 * A saved basket, coffer, crate or cargo pod. The saved pod has only its cap
 * `top`, not the socket the named pod adds.
 */
export function createScenicContainer(
  params: AutoMovieArchetypeScenicContainer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScenicContainer.Affordance,
  AutoMovieArchetypeScenicContainer.Dimension
> {
  switch (params.kind) {
    case "cargoPod":
      return createCargoPodArchetype(params, seed, true);
    case "plankCoffer":
      return createPlankCofferArchetype(params, seed);
    case "moldedCrate":
      return createMoldedCrateArchetype(params, seed);
    case "coilBasket":
    case "woodenFishBasket":
      return createScenicBasketArchetype({ ...params, kind: params.kind }, seed);
  }
}
