import type { AutoMovieArchetypeStylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";

/** Authored colors of a stylus, which its author may replace. */
export const STYLUS_COLORS: Readonly<
  Record<AutoMovieArchetypeStylus.Colored, string>
> = {
  eraser: "#b9bcc2",
  nose: "#3a3d42",
  barrel: "#2c2f33",
  button: "#6b6f76",
};
