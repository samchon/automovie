import type { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";

/** Authored colors of a fishing rod, which its author may replace. */
export const FISHING_ROD_COLORS: Readonly<
  Record<AutoMovieArchetypeFishingRod.Colored, string>
> = {
  handle: "#b58a5a",
  blank: "#2c2f33",
};
