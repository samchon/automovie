import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/** The color of each carrier where the author states none. Authored. */
export const HOLSTER_COLORS: Readonly<
  Record<AutoMovieArchetypeHolster.Kind, string>
> = {
  holster: "#2c2f33",
  scabbard: "#4a3426",
  sheath: "#4a3426",
  quiver: "#6b4a2b",
  pouch: "#1f1a17",
};
