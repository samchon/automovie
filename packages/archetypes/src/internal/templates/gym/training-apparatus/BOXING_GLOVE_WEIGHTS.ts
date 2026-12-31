import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/** Each boxing glove weight's mass, kilograms, from its named ounces. */
export const BOXING_GLOVE_WEIGHTS = {
  "8oz": { mass: 8 * AutoMovieArchetypeUnits.OUNCE },
  "10oz": { mass: 10 * AutoMovieArchetypeUnits.OUNCE },
  "12oz": { mass: 12 * AutoMovieArchetypeUnits.OUNCE },
} satisfies Readonly<Record<string, Readonly<{ mass: number }>>>;
