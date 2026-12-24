import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";

/** Authored colors of a lectern, which its author may replace. */
export const LECTERN_COLORS: Readonly<
  Record<AutoMovieArchetypeLectern.Colored, string>
> = {
  cabinet: "#6b4a2f",
  surface: "#7d5a3c",
};
