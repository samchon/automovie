import type { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";

/**
 * Each carry basket whole, width x depth x height:
 * RISATORP 25 x 26 x 18 and 42 x 27 x 23 cm
 * (https://www.ikea.com/au/en/p/risatorp-basket-white-60480544/,
 * https://www.ikea.com/gb/en/p/risatorp-basket-white-20527633/).
 */
export const BASKET_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeCarryBasket.Model, "specimen">,
    AutoMovieArchetypeCarryBasket.Figures
  >
> = {
  risatorp25: { width: 0.25, depth: 0.26, height: 0.18 },
  risatorp42: { width: 0.42, depth: 0.27, height: 0.23 },
};
