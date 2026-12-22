import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";

/**
 * Authored size of a charged 1 3/4 in attack line with a fog nozzle, the hand
 * line a two-member team advances.
 *
 * The bore is the line's trade size.
 */
export const HOSE_LINE_SIZE: Readonly<AutoMovieArchetypeHoseLine.ISize> = {
  bore: 0.0445,
  outer: 0.055,
  length: 3,
  nozzle: 0.25,
  spacing: 1,
  bail: 90,
  flex: 45,
  mass: 9,
};
