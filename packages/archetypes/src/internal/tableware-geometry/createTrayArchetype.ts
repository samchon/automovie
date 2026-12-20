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
  const { kind, ...rest } = params;
  return kind === "basket"
    ? createCarryBasketArchetype(rest, seed)
    : createServingTrayArchetype(rest, seed);
}
