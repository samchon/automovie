import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * Each kind's models whole, height, body diameter and
 * mass: O-I's 30416 222.9 x 60.9 mm and 205 g, 30242 222.4 x 60.4 mm and 285
 * g, 30001 209 x 61.3 mm and 210 g (O-I Beer and Cider Bottle Selection 2017,
 * pp. 5-6,
 * https://brewersguild.org.nz/wp-content/uploads/2024/04/2017-O-I-Glass-Guide-Beer-Cider-Bottle-Selection.pdf),
 * and Berlin's 226.5 x 60.4 mm and 220 g
 * (https://berlinpackaging.eu/en-international/products/long-neck-se-330ml-cr-26-flint).
 */
export const DRINKWARE_MODELS: Readonly<{
  [K in AutoMovieArchetypeDrinkware.Kind]?: Readonly<
    Record<
      Exclude<AutoMovieArchetypeDrinkware.IKindModels[K], "specimen">,
      AutoMovieArchetypeDrinkware.Figures
    >
  >;
}> = {
  beerBottle: {
    oi30416: { height: 0.2229, diameter: 0.0609, mass: 0.205 },
    oi30242: { height: 0.2224, diameter: 0.0604, mass: 0.285 },
    oi30001: { height: 0.209, diameter: 0.0613, mass: 0.21 },
    berlinSE330: { height: 0.2265, diameter: 0.0604, mass: 0.22 },
  },
};
