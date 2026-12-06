import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartHorseCart } from "./buildCartHorseCart";

import { fitCartHarness } from "./fitCartHarness";

import type { AutoMovieArchetypeHorseCart } from "../../vehicles/AutoMovieArchetypeHorseCart";

/** Horse-drawn two-wheeled cart. */
export function createHorseCartArchetype(
  params: AutoMovieArchetypeHorseCart.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeHorseCart.Dimension
> {
  return buildCartConstruction(
    "cart",
    params,
    seed,
    buildCartHorseCart,
    fitCartHarness,
  );
}
