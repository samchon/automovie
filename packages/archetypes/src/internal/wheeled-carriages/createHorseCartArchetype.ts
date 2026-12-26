import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeHorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { CART_BETWEEN_HUBS } from "./CART_BETWEEN_HUBS";
import { CART_HARNESS_CONSTRAINTS } from "./CART_HARNESS_CONSTRAINTS";
import type { ICartBody } from "./ICartBody";
import { addCartTerms } from "./addCartTerms";
import { declareCart } from "./declareCart";
import { declareCartBench } from "./declareCartBench";
import { declareCartHarnessShafts } from "./declareCartHarnessShafts";
import { designCart } from "./designCart";
import { readCartAnimal } from "./readCartAnimal";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";

/**
 * Horse-drawn two-wheeled cart: a bench behind a dash, whose floor reaches from hub
 * to hub and ahead to the single tree, between shafts made to one animal's harness.
 */
export function createHorseCartArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const body: ICartBody = declareCartBench({
    axle: "axle",
    half: CART_BETWEEN_HUBS,
    cushion: addCartTerms([1, CART_BETWEEN_HUBS], [-1, { cushionInset: 1 }]),
    front: { singleTreeAhead: 1 },
    dash: true,
    back: false,
  });
  return declareCart(
    designCart(
      "cart",
      {
        ...rollCartOnOneAxle(
          body,
          [declareCartHarnessShafts(body.floor)],
          { track: 1 },
          params.spokes ?? 12,
          CART_HARNESS_CONSTRAINTS,
        ),
        figures: readCartAnimal(params.animal, "harness"),
      },
      params,
      true,
    ),
    params,
    seed,
  );
}
