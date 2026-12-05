/**
 * Decay length of the pull up the trunk, mm: the former trunk's back pull
 * fell from 0.574 at the ring to 0.155 at 64 mm above it (stations 0 and
 * 0.09825 of its 654 mm column), so `exp(-64 / L) = 0.155 / 0.574` gives
 * 49 mm. Fitted, flagged.
 */
export const HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY: number = 49;
