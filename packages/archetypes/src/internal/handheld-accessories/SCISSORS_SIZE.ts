import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";

/** Authored size of household scissors, metres, degrees and kilograms. */
export const SCISSORS_SIZE: Readonly<AutoMovieArchetypeScissors.ISize> = {
  length: 8 * AutoMovieArchetypeUnits.INCH,
  blade: 0.1,
  ring: 0.022,
  opening: 30,
  mass: 0.08,
};
