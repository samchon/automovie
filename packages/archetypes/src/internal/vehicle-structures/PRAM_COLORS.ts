import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/** Authored colors of a pram, which its author may replace. */
export const PRAM_COLORS: Readonly<
  Record<AutoMovieArchetypePram.Colored, string>
> = {
  cloth: "#3a4a6b",
  hood: "#2e3b57",
  frame: "#8a8d91",
  handle: "#2c2f33",
  wheels: "#55595f",
  tyres: "#1d1f22",
};
