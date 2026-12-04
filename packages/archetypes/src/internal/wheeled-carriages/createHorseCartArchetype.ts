import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartHorseCart } from "./buildCartHorseCart";

import { fitCartHarness } from "./fitCartHarness";

import { AutoMovieArchetypeHorseCart } from "../../vehicles/AutoMovieArchetypeHorseCart";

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
