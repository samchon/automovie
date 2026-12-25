import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/** Authored colors of a handgun, which its author may replace. */
export const HANDGUN_COLORS: Readonly<
  Record<AutoMovieArchetypeHandgun.Colored, string>
> = {
  steel: "#2c2f33",
  grip: "#2c2f33",
  stock: "#6b4a2f",
  fittings: "#55595f",
  magazine: "#3f4246",
  rounds: "#b08d57",
  ball: "#55595f",
};
