import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";

/** The Rules of Golf's hole over an estimated 20 mm floor, metres. */
export const PUTTING_GREEN_HOLE: Readonly<AutoMovieArchetypePuttingGreen.IHole> = {
  /** The hole's diameter, metres: Rules of Golf definition of Hole, 4.25 in. */
  diameter: 4.25 * AutoMovieArchetypeUnits.INCH,
  /** The hole's depth, metres: Rules of Golf definition of Hole, at least 4 in. */
  depth: 4 * AutoMovieArchetypeUnits.INCH,
  floor: 0.02,
};
