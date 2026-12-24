import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";

/** What fits a pair of shafts to one horse and its harness, all of it measured. */
export const CART_HARNESS_LIMITS: NonNullable<
  IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["limits"]
> = {
  girth: CART_LENGTH_LIMIT,
  saddleBehind: { ...CART_LENGTH_LIMIT, maximum: "buttockLength", open: "both" },
  buttockLength: CART_LENGTH_LIMIT,
  terretX: CART_LENGTH_LIMIT,
  terretHeight: CART_LENGTH_LIMIT,
  tugHeight: CART_LENGTH_LIMIT,
  draftHeight: CART_LENGTH_LIMIT,
  halfWidthPerGirth: {
    ...CART_LENGTH_LIMIT,
    unit: "",
    maximum: 0.25,
    open: "both",
    source: "The closed girth is longer than twice the barrel width.",
  },
  lineGripHeight: CART_LENGTH_LIMIT,
  lineGripAhead: CART_LENGTH_LIMIT,
  singleTreeAhead: CART_LENGTH_LIMIT,
};
