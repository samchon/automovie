import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";

/** Authored colors of an arrow, which its author may replace. */
export const ARROW_COLORS: Readonly<
  Record<AutoMovieArchetypeArrow.Colored, string>
> = { shaft: "#b98d5b", head: "#55595f", feathers: "#d8d5cc" };
