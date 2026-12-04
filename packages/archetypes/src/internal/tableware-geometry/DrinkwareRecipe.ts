import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrinkware } from "../../props/AutoMovieArchetypeDrinkware";
import { DRINKWARE_BANDS } from "../../props/constants/DRINKWARE_BANDS";

/*
 * The recipe values AutoMovieArchetypeDrinkware publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DrinkwareRecipe {
  /*
   * A beer bottle's breaking energy, joules, by its fill: "Full bottles broke
   * at 30J impact energy, empty bottles at 40J", standard half-litre beer
   * bottles in a drop tower (Bolliger et al., Are full or empty beer bottles
   * sturdier and does their fracture-threshold suffice to break the human
   * skull?, J. Forensic Leg. Med. 16(3):138-142, 2009, abstract,
   * https://britglass.org.uk/knowledge-base/digital-library-and-information-services/are-full-or-empty-beer-bottles-sturdier-and).
   * These two fill endpoints publish fracture thresholds in the model.
   */
  export const BREAKING: Readonly<Record<number, number>> = { 0: 40, 1: 30 };

  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeDrinkware.Kind[] = [
    "mug",
    "cup",
    "glass",
    "wineGlass",
    "beerBottle",
    "waterBottle",
    "wineBottle",
  ];

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeDrinkware.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    diameter: "m",
    handleDiameter: "m",
    handleOpening: "m",
    handleLoop: "m",
    stemLength: "m",
    stemDiameter: "m",
    baseDiameter: "m",
    neckDiameter: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first, height, body diameter and
   * mass: O-I's 30416 222.9 x 60.9 mm and 205 g, 30242 222.4 x 60.4 mm and 285
   * g, 30001 209 x 61.3 mm and 210 g (O-I Beer and Cider Bottle Selection 2017,
   * pp. 5-6,
   * https://brewersguild.org.nz/wp-content/uploads/2024/04/2017-O-I-Glass-Guide-Beer-Cider-Bottle-Selection.pdf),
   * and Berlin's 226.5 x 60.4 mm and 220 g
   * (https://berlinpackaging.eu/en-international/products/long-neck-se-330ml-cr-26-flint).
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeDrinkware.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeDrinkware.IKindModels[K],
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

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeDrinkware.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeDrinkware.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = DRINKWARE_BANDS;
}
