import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { createCarryBasketArchetype } from "./createCarryBasketArchetype";
import { createServingTrayArchetype } from "./createServingTrayArchetype";

/** A saved serving tray or carry basket. */
export function createTrayArchetype(
  params: AutoMovieArchetypeTray.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTray.Affordance,
  AutoMovieArchetypeTray.Dimension
> {
  return params.kind === "basket"
    ? createCarryBasketArchetype(params, seed)
    : createServingTrayArchetype(params, seed);
}
