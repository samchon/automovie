import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";
import { CART_ROUNDING } from "./CART_ROUNDING";
import type { ICartBuild } from "./ICartBuild";
import { readCartAnimal } from "./readCartAnimal";

/**
 * A fixed pole that ends at the yoke of the animals that draw it. Where the author
 * states its end too, the gap between the two is told. Without an animal the author
 * alone states it.
 */
export function fitCartPole(
  params: Pick<AutoMovieArchetypeCart.IParams, "animal" | "tongueHeight">,
): Pick<ICartBuild, "constraints" | "figures" | "laws" | "limits"> {
  if (params.animal === undefined) return { constraints: [] };
  const { yokeHeight } = readCartAnimal(params.animal, "pole");
  return {
    figures: { yokeHeight, tongueHeight: params.tongueHeight ?? yokeHeight },
    limits: {
      tongueHeight: {
        ...CART_LENGTH_LIMIT,
        source: "the site `withers` or `hitch` of the animal.",
      },
    },
    laws: {
      yokeGap: difference(
        quantity<Dimension>("tongueHeight"),
        quantity<Dimension>("yokeHeight"),
      ),
    },
    constraints: [
      {
        terms: { yokeGap: 1 },
        minimum: -CART_ROUNDING,
        maximum: CART_ROUNDING,
        reason: "The pole ends at the yoke on the animals' withers.",
      },
    ],
  };
}

type Dimension = AutoMovieArchetypeCart.Dimension;
