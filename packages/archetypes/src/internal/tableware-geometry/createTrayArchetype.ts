import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { createCarryBasketArchetype } from "./createCarryBasketArchetype";
import { createServingTrayArchetype } from "./createServingTrayArchetype";

/** A saved serving tray or carry basket. */
export function createTrayArchetype(
  params: AutoMovieArchetypeTray.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTray.Affordance,
  AutoMovieArchetypeTray.Dimension
> {
  return params.kind === "basket"
    ? createCarryBasketArchetype(params, seed)
    : createServingTrayArchetype(params, seed);
}
