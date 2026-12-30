import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { createCarriageArchetype } from "../wheeled-carriages/createCarriageArchetype";
import { createChariotArchetype } from "../wheeled-carriages/createChariotArchetype";
import { createHorseCartArchetype } from "../wheeled-carriages/createHorseCartArchetype";
import { createLimberArchetype } from "../wheeled-carriages/createLimberArchetype";
import { createOwnCartArchetype } from "../wheeled-carriages/createOwnCartArchetype";
import { createRickshawArchetype } from "../wheeled-carriages/createRickshawArchetype";
import { createWagonArchetype } from "../wheeled-carriages/createWagonArchetype";

/**
 * A wheeled load carrier, pushed by hand or drawn: a shopping trolley, a
 * wheelbarrow, a horse's two-wheeled cart, a runner's rickshaw, a pair's
 * chariot, an artillery limber, a four-wheeled wagon, a closed carriage, or a drawn
 * carrier of the parts that its author states.
 */
export function createCartArchetype(
  params: AutoMovieArchetypeCart.IParams | AutoMovieArchetypeCart.IOwnParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  switch (params.kind) {
    case "own":
      return createOwnCartArchetype(params, seed);
    case "trolley":
      return AutoMovieArchetypeShoppingTrolley.create(params, seed);
    case "wheelbarrow":
      return AutoMovieArchetypeWheelbarrow.create(params, seed);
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
