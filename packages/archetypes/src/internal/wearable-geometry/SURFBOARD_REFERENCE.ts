import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * What a board measures where its author says nothing and no share of its own
 * size gives it, metres and kilograms.
 *
 * Shapers state a board's nose and tail widths a foot from either end, which
 * `gauge` holds. The rest is authored: the maker's size chart read for
 * `SURFBOARD_MODELS` gives length, width and thickness alone.
 */
export const SURFBOARD_REFERENCE = {
  gauge: 12 * AutoMovieArchetypeUnits.INCH,
  footLength: 0.15,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>
>;

/** What a board's fins measure where its author says nothing; all authored. */
export const SURFBOARD_FIN_REFERENCE = {
  finHeight: 0.115,
  finBase: 0.112,
  finTip: 0.03,
  finSweep: 0.09,
  finThickness: 0.006,
  finRoot: 0.006,
  finInset: 0.09,
  sideFinInset: 0.28,
  sideFinSpacing: 0.29,
  finMass: 0.06,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>
>;
