import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";

/** Each boxing glove weight's mass, kilograms, from its named ounces. */
export const BOXING_GLOVE_WEIGHTS: Readonly<
  Record<AutoMovieArchetypeBoxingGlove.Weight, Readonly<{ mass: number }>>
> = {
  "8oz": { mass: 8 * AutoMovieArchetypeUnits.OUNCE },
  "10oz": { mass: 10 * AutoMovieArchetypeUnits.OUNCE },
  "12oz": { mass: 12 * AutoMovieArchetypeUnits.OUNCE },
};
