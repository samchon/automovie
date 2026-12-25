import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

/** Authored colors of a ball glove, which its author may replace. */
export const GLOVE_COLORS: Readonly<
  Record<AutoMovieArchetypeGlove.Colored, string>
> = {
  leather: "#8b4513",
  web: "#c79a62",
};
