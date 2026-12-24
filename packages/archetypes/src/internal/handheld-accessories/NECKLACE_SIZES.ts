import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { NECKLACE_CLASP } from "./NECKLACE_CLASP";
import { NECKLACE_SIDE } from "./NECKLACE_SIDE";

/** The authored sizes of each kind where its author states none, metres and degrees. */
export const NECKLACE_SIZES: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeNecklace.Dimension, number>>>
  >
> = {
  chain: {
    thread: 0.0015,
    hold: NECKLACE_CLASP,
    claspLength: 0.012,
    discThickness: 0.004,
  },
  ribbon: { thread: 0.004, hold: NECKLACE_SIDE, discThickness: 0.004 },
};
