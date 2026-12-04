import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeCarriage } from "../../vehicles/AutoMovieArchetypeCarriage";

import { AutoMovieArchetypeChariot } from "../../vehicles/AutoMovieArchetypeChariot";

import { AutoMovieArchetypeHorseCart } from "../../vehicles/AutoMovieArchetypeHorseCart";

import { AutoMovieArchetypeLimber } from "../../vehicles/AutoMovieArchetypeLimber";

import { AutoMovieArchetypeRickshaw } from "../../vehicles/AutoMovieArchetypeRickshaw";

import { AutoMovieArchetypeShoppingTrolley } from "../../vehicles/AutoMovieArchetypeShoppingTrolley";

import { AutoMovieArchetypeWagon } from "../../vehicles/AutoMovieArchetypeWagon";

import { AutoMovieArchetypeWheelbarrow } from "../../vehicles/AutoMovieArchetypeWheelbarrow";

import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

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
      return AutoMovieArchetypeShoppingTrolley.create(params, seed);
    case "wheelbarrow":
      return AutoMovieArchetypeWheelbarrow.create(params, seed);
    case "cart":
      return AutoMovieArchetypeHorseCart.create(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "multiUse",
            "dennettGig",
          ] as const),
        },
        seed,
      );
    case "rickshaw":
      return AutoMovieArchetypeRickshaw.create(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "edo89210382",
            "edo90360001",
            "powerhouse245268",
          ] as const),
        },
        seed,
      );
    case "chariot":
      return AutoMovieArchetypeChariot.create(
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
      return AutoMovieArchetypeLimber.create(params, seed);
    case "wagon":
      return AutoMovieArchetypeWagon.create(params, seed);
    case "carriage":
      return AutoMovieArchetypeCarriage.create(
        {
          ...params,
          model: admitVariantOption("cart", "model", params.model, [
            "brewster",
            "minerStevens",
            "peters",
          ] as const),
        },
        seed,
      );
  }
}
