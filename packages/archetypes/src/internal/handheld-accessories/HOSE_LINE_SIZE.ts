import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";

/**
 * A charged 1 3/4 in (44 mm) attack line with a fog nozzle, the hand line a
 * two-member team advances. The hose's bore is its trade size; its outer
 * diameter, the nozzle's proportions, the members' spacing, the bail's swing
 * and the charged segment's mass are provisional estimates.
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
