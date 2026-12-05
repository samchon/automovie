import { AutoMovieArchetypeCigarette } from "../../props/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeLighter } from "../../props/AutoMovieArchetypeLighter";
import type { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";
import { SMOKING_PROP_DRAW_KINDS } from "./SMOKING_PROP_DRAW_KINDS";

/** The original kinds for the saved smoking prop recipe. */
const KINDS: typeof SMOKING_PROP_DRAW_KINDS = SMOKING_PROP_DRAW_KINDS;

/** The named producer selected by each saved kind. */
const PRODUCERS = {
  cigarette: AutoMovieArchetypeCigarette.create,
  lighter: AutoMovieArchetypeLighter.create,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeSmoking.Kind, unknown>
>;

/**
 * The recipe values `AutoMovieArchetypeSmoking` publishes. Its builders read
 * them here, so no builder imports the owner that imports it.
 */
export const SmokingRecipe = {
  KINDS,
  PRODUCERS,
} as const;
