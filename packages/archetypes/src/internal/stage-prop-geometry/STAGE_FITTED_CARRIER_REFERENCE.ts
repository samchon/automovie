import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";

/** The carrier's walls and clearance where its author says nothing, metres; estimated. */
export const STAGE_FITTED_CARRIER_REFERENCE = {
  wall: 0.012,
  gap: 0.006,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStageFittedCarrier.Dimension, number>>
>;
