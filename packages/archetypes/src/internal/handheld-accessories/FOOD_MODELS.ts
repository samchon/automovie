import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";

/**
 * Each kind's models whole, the default first: USDA FoodData Central 171688,
 * Apples, raw, with skin, its portions 2 1/2, 2 3/4, 3 and 3 1/4 in across at
 * 101, 149, 182 and 223 g (https://api.nal.usda.gov/fdc/v1/food/171688).
 */
export const FOOD_MODELS: Readonly<{
  [K in AutoMovieArchetypeFood.Kind]?: Readonly<
    Record<AutoMovieArchetypeFood.IKindModels[K], AutoMovieArchetypeFood.Figures>
  >;
}> = {
  apple: {
    extraSmall: { diameter: 2.5 * AutoMovieArchetypeUnits.INCH, mass: 0.101 },
    small: { diameter: 2.75 * AutoMovieArchetypeUnits.INCH, mass: 0.149 },
    medium: { diameter: 3 * AutoMovieArchetypeUnits.INCH, mass: 0.182 },
    large: { diameter: 3.25 * AutoMovieArchetypeUnits.INCH, mass: 0.223 },
  },
};
