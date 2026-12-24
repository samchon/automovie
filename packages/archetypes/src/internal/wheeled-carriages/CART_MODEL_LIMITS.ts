import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";

/** What a read model's source leaves open, which its author measures. */
export const CART_MODEL_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCart.Model,
      IAutoMovieModelOption<AutoMovieArchetypeCart.Dimension>["limits"]
    >
  >
> = {
  dennettGig: {
    track: {
      ...CART_LENGTH_LIMIT,
      maximum: 6 * AutoMovieArchetypeUnits.FOOT,
      source:
        "Wheel centres inside the 6 ft overall width, https://www.thecarriagefoundation.org.uk/item/dennett-gig",
    },
  },
  edo90360001: { wheelDiameter: CART_LENGTH_LIMIT },
  powerhouse245268: { wheelDiameter: CART_LENGTH_LIMIT },
  peters: { wheelbase: { ...CART_LENGTH_LIMIT, maximum: "length" } },
};
