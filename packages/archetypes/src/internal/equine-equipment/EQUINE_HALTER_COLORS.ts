import type { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";

/** Authored colors of a halter, which its author may replace. */
export const EQUINE_HALTER_COLORS: Readonly<
  Record<AutoMovieArchetypeHalter.Colored, string>
> = {
  strap: "#5a3a22",
  buckle: "#b9bcc0",
};
