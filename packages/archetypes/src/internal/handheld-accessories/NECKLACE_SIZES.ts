import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";

/**
 * The estimated sizes of each kind where its author states none, metres and
 * degrees. A chain is held beside its clasp and a ribbon at its widest points.
 */
export const NECKLACE_SIZES: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeNecklace.Dimension, number>>>
  >
> = {
  chain: {
    thread: 0.0015,
    hold: 35,
    claspLength: 0.012,
    discThickness: 0.004,
  },
  ribbon: { thread: 0.004, hold: 90, discThickness: 0.004 },
};
