import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";

/** What a board's fins measure where its author says nothing; all estimates. */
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
