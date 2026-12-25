import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** Authored colors of a tent, which its author may replace. */
export const TENT_COLORS: Readonly<
  Record<AutoMovieArchetypeTent.Colored, string>
> = {
  outer: "#c9c2a8",
  inner: "#e6e1d2",
  groundsheet: "#6d7468",
  poles: "#9aa0a4",
  lines: "#d9d5c6",
  pegs: "#9aa0a4",
};
