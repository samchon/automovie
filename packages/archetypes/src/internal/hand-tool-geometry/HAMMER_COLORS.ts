import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";

/** Authored colors of a hammer, which its author may replace. */
export const HAMMER_COLORS: Readonly<
  Record<AutoMovieArchetypeHammer.Colored, string>
> = {
  head: "#55595f",
  handle: "#8a5a35",
};
