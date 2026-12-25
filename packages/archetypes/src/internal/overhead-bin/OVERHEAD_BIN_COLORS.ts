import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** The colours of a bin, which are chosen and which an author can state over. */
export const OVERHEAD_BIN_COLORS: Readonly<
  Record<AutoMovieArchetypeOverheadBin.Colored, string>
> = {
  shell: "#e4e2dc",
  door: "#d6d3cc",
  latch: "#7a7f86",
};
