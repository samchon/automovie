import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { createCarriageArchetype } from "../wheeled-carriages/createCarriageArchetype";

import { createChariotArchetype } from "../wheeled-carriages/createChariotArchetype";

import { createHorseCartArchetype } from "../wheeled-carriages/createHorseCartArchetype";

import { createLimberArchetype } from "../wheeled-carriages/createLimberArchetype";

import { createRickshawArchetype } from "../wheeled-carriages/createRickshawArchetype";

import { createShoppingTrolleyArchetype } from "../wheeled-carriages/createShoppingTrolleyArchetype";

import { createWagonArchetype } from "../wheeled-carriages/createWagonArchetype";

import { createWheelbarrowArchetype } from "../wheeled-carriages/createWheelbarrowArchetype";

import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

/**
 * A wheeled load carrier, pushed by hand or drawn: a shopping trolley, a
 * wheelbarrow, a horse's two-wheeled cart, a runner's rickshaw, a pair's
 * chariot, an artillery limber, a four-wheeled wagon or a closed carriage.
 */
export function createCartArchetype(
  params: AutoMovieArchetypeCart.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const kind: AutoMovieArchetypeCart.Kind = params.kind;
  // The selected producer validates its options from the saved parameter union.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  switch (kind) {
    case "trolley":
      return createShoppingTrolleyArchetype(params, seed);
    case "wheelbarrow":
      return createWheelbarrowArchetype(params, seed);
    case "cart":
      return createHorseCartArchetype(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "multiUse",
            "dennettGig",
          ]),
        },
        seed,
      );
    case "rickshaw":
      return createRickshawArchetype(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "edo89210382",
            "edo90360001",
            "powerhouse245268",
          ]),
        },
        seed,
      );
    case "chariot":
      return createChariotArchetype(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "carter120",
            "carter121",
            "carter122",
            "carter161",
            "carter332",
            "carter333",
          ]),
        },
        seed,
      );
    case "limber":
      return createLimberArchetype(params, seed);
    case "wagon":
      return createWagonArchetype(params, seed);
    case "carriage":
      return createCarriageArchetype(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "brewster",
            "minerStevens",
            "peters",
          ]),
        },
        seed,
      );
  }
}
