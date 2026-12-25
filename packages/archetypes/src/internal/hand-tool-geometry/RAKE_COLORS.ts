import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";

/** Authored colors of a rake or a hoe, which its author may replace. */
export const RAKE_COLORS: Readonly<
  Record<AutoMovieArchetypeRake.Colored, string>
> = {
  head: "#5c6066",
  handle: "#b98d5b",
};
