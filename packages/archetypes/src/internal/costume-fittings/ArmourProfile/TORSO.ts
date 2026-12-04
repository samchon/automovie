import type { ITorso } from "./ITorso";

/*
 * Named envelopes and fitting boundaries shared by every armour wall.
 */
/**
 * Explicit coarse shirt/torso topology, dimensionless and not historical
 * measurements.
 */
export const TORSO: Readonly<ITorso> = {
  breadthShare: 1 / 3,
  neckBreadthShare: 1 / 3,
  neckHeightShare: 1 / 6,
  sleeveHeightShare: 1 / 3,
};
