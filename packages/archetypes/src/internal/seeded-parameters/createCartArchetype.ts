import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { createCarriageArchetype } from "../wheeled-carriages/createCarriageArchetype";
import { createChariotArchetype } from "../wheeled-carriages/createChariotArchetype";
import { createHorseCartArchetype } from "../wheeled-carriages/createHorseCartArchetype";
import { createLimberArchetype } from "../wheeled-carriages/createLimberArchetype";
import { createRickshawArchetype } from "../wheeled-carriages/createRickshawArchetype";
import { createShoppingTrolleyArchetype } from "../wheeled-carriages/createShoppingTrolleyArchetype";
import { createWagonArchetype } from "../wheeled-carriages/createWagonArchetype";
import { createWheelbarrowArchetype } from "../wheeled-carriages/createWheelbarrowArchetype";

/**
 * A wheeled load carrier, pushed by hand or drawn: a shopping trolley, a
 * wheelbarrow, a horse's two-wheeled cart, a runner's rickshaw, a pair's
 * chariot, an artillery limber, a four-wheeled wagon or a closed carriage.
 */
export function createCartArchetype(
  params: AutoMovieArchetypeCart.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const kind: AutoMovieArchetypeCart.Kind = params.kind;
  switch (kind) {
    case "trolley":
      return createShoppingTrolleyArchetype(params, seed);
    case "wheelbarrow":
      return createWheelbarrowArchetype(params, seed);
    case "cart":
      return createHorseCartArchetype(params, seed);
    case "rickshaw":
      return createRickshawArchetype(params, seed);
    case "chariot":
      return createChariotArchetype(params, seed);
    case "limber":
      return createLimberArchetype(params, seed);
    case "wagon":
      return createWagonArchetype(params, seed);
    case "carriage":
      return createCarriageArchetype(params, seed);
  }
}
