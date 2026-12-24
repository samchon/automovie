import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";

/**
 * Foods, each with its own width and mass.
 *
 * @reference USDA FoodData Central 171688, Apples, raw, with skin,
 *   https://api.nal.usda.gov/fdc/v1/food/171688: the width and the weight of
 *   its four whole-apple portions.
 */
export const FOOD_MODELS: Readonly<{
  [K in AutoMovieArchetypeFood.Kind]?: Readonly<
    Record<
      Exclude<AutoMovieArchetypeFood.IKindModels[K], "specimen">,
      AutoMovieArchetypeFood.Figures
    >
  >;
}> = {
  apple: {
    extraSmall: { diameter: 2.5 * AutoMovieArchetypeUnits.INCH, mass: 0.101 },
    small: { diameter: 2.75 * AutoMovieArchetypeUnits.INCH, mass: 0.149 },
    medium: { diameter: 3 * AutoMovieArchetypeUnits.INCH, mass: 0.182 },
    large: { diameter: 3.25 * AutoMovieArchetypeUnits.INCH, mass: 0.223 },
  },
};
