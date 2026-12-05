import type { StageBladeConstructionSpan } from "./StageBladeConstructionSpan";

/**
 * The sabre's striking part, as shares of its length from the handle's end:
 * its whole blade above the guard, which a sabre touch may land with (FIE
 * Technical Rules, the sabre's valid hit), taken from the guard's end at
 * 0.2.
 */
const SABRE_EDGE: StageBladeConstructionSpan = [0.2, 1];

/** Accepted profiles sharing this producer's geometry and actor contacts. */
const KINDS = ["foil", "epee", "sabre"] as const;

/**
 * The recipe values `AutoMovieArchetypeStageFencingProp` publishes. Its
 * builders read them here, so no builder imports the owner that imports it.
 */
export const StageFencingPropRecipe = {
  SABRE_EDGE,
  KINDS,
} as const;
