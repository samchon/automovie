import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";

/**
 * What a starting block measures where its author says nothing, metres. World
 * Athletics Technical Rule 15.2 asks for a cover the shoes' spikes can enter,
 * for clamps and for pins in the track, and leaves their sizes to the maker and
 * the track; no maker read gives them, so they are estimated.
 */
export const STARTING_BLOCK_REFERENCE = {
  coverThickness: 0.006,
  clampLength: 0.06,
  clampHeight: 0.04,
  spikeLength: 0.009,
  spikeDiameter: 0.004,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStartingBlock.Dimension, number>>
>;
