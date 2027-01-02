import type { AutoMovieArchetypeSideDrum } from "../../../templates/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const SIDE_DRUM_REFERENCE: Readonly<Record<AutoMovieArchetypeSideDrum.Dimension, number>> = {
  diameter: 14 * AutoMovieArchetypeUnits.INCH,
  depth: AutoMovieArchetypeUnits.FOOT,
  mass: 6,
};
