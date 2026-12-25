import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";

/**
 * What a board measures where its author says nothing and no share of its own
 * size gives it, metres and kilograms.
 *
 * Shapers state a board's nose and tail widths a foot from either end, which
 * `gauge` holds. The rest is estimated: the maker's size chart read for
 * `SURFBOARD_MODELS` gives length, width and thickness alone.
 */
export const SURFBOARD_REFERENCE = {
  gauge: 12 * AutoMovieArchetypeUnits.INCH,
  footLength: 0.15,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>
>;
