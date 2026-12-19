import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScenicContainer.Affordance,
  AutoMovieArchetypeScenicContainer.Dimension
> {
  switch (params.kind) {
    case "cargoPod":
      return createCargoPodArchetype(
        params,
        seed,
        true,
      ) as AutoMovieArchetype.IConstruction<
        "top",
        AutoMovieArchetypeScenicContainer.Dimension
      >;
    case "plankCoffer":
      return createPlankCofferArchetype(params, seed);
    case "moldedCrate":
      return createMoldedCrateArchetype(params, seed);
    case "coilBasket":
    case "woodenFishBasket":
    default:
      return createScenicBasketArchetype({ ...params, kind: params.kind }, seed);
  }
}
