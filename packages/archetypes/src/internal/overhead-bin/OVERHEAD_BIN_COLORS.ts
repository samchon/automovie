import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";

/** The authored colours of a bin; none was measured. */
export const OVERHEAD_BIN_COLORS: Readonly<
  Record<AutoMovieArchetypeOverheadBin.Colored, string>
> = {
  shell: "#e4e2dc",
  door: "#d6d3cc",
  latch: "#7a7f86",
};
