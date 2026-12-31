import type { AutoMovieArchetypeHoseLine } from "../../../../../templates/props/AutoMovieArchetypeHoseLine";

/**
 * Estimated size of a charged 1 3/4 in attack line with a fog nozzle, the hand
 * line a two-member team advances.
 *
 * The bore is the line's trade size.
 */
export const HOSE_LINE_SIZE: Readonly<AutoMovieArchetypeHoseLine.ISize> = {
  bore: 0.0445,
  outer: 0.055,
  length: 3,
  nozzle: 0.25,
  nozzleDiameter: 0.07,
  outlet: 0.025,
  coupling: 0.03,
  hold: 0.1,
  spacing: 1,
  backup: 0.3,
  bailWidth: 0.09,
  bailReach: 0.065,
  bailSetback: 0.08,
  bailThickness: 0.01,
  bail: 90,
  flex: 45,
  mass: 9,
};
