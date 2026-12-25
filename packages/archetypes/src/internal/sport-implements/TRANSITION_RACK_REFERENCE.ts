import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";

/**
 * What a transition rack measures where its author says nothing, metres: how
 * far fore and aft of the bar each leg aims at the floor, estimated.
 */
export const TRANSITION_RACK_REFERENCE = {
  spread: 0.4,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeTransitionRack.Dimension, number>>
>;
