import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/**
 * The wheels' radii, metres: the Bugaboo Fox 5's 8.5 in front and 12 in rear
 * wheels.
 */
export const PRAM_WHEEL: Readonly<AutoMovieArchetypePram.IWheel> = {
  front: (8.5 * AutoMovieArchetypeUnits.INCH) / 2,
  rear: (12 * AutoMovieArchetypeUnits.INCH) / 2,
};

/** Authored thickness of a wheel with its tyre where its author states none, metres. */
export const PRAM_WHEEL_WIDTH: number = 0.03;
