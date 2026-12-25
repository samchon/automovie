import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";

/** Estimated size of household scissors, metres, degrees and kilograms. */
export const SCISSORS_SIZE: Readonly<AutoMovieArchetypeScissors.ISize> = {
  length: 8 * AutoMovieArchetypeUnits.INCH,
  blade: 0.1,
  bladeWidth: 0.012,
  thickness: 0.002,
  overlap: 0.004,
  ring: 0.022,
  bow: 0.004,
  opening: 30,
  mass: 0.08,
};
