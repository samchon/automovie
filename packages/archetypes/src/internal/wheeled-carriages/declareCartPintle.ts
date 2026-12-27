import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ICartForm } from "./ICartForm";
import { measureCartTerms } from "./measureCartTerms";
import { placeCart } from "./placeCart";

/** A hook behind a chest's frame, from which another load trails. */
export function declareCartPintle(): ICartForm {
  const height = quantity<Dimension>("pintleHeight");
  return {
    parts: declareBars<Dimension>([
      {
        id: "pintle",
        radius: scaled(0.5, quantity<Dimension>("pintleDiameter")),
        from: placeCart(0, height, measureCartTerms({ frameRear: -1 })),
        to: placeCart(
          0,
          height,
          measureCartTerms({ frameRear: -1, pintleLength: -1 }),
        ),
        color: "metal",
        density: MATERIAL_DENSITIES.wroughtIron,
      },
    ]),
    sites: [
      {
        id: "pintle",
        at: placeCart(
          0,
          height,
          measureCartTerms({ frameRear: -1, pintleHook: -1 }),
        ),
      },
    ],
  };
}

type Dimension = AutoMovieArchetypeCart.Dimension;
