import type { AutoMovieArchetypeFood } from "../../../templates/props/AutoMovieArchetypeFood";

export const FOOD_MODELS: Readonly<{
  apple: Readonly<Record<AutoMovieArchetypeFood.AppleModel, Readonly<{ diameter: number; mass: number }>>>;
}> = {
  apple: {
    extraSmall: { diameter: 2.5 * 0.0254, mass: 0.101 },
    small: { diameter: 2.75 * 0.0254, mass: 0.149 },
    medium: { diameter: 3 * 0.0254, mass: 0.182 },
    large: { diameter: 3.25 * 0.0254, mass: 0.223 },
  },
};
