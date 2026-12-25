import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/** Authored colors of a long gun, which its author may replace. */
export const LONG_GUN_COLORS: Readonly<
  Record<AutoMovieArchetypeLongGun.Colored, string>
> = {
  stock: "#2c2f33",
  foreEnd: "#55595f",
  steel: "#2c2f33",
  fittings: "#55595f",
  pipes: "#b08d57",
};
