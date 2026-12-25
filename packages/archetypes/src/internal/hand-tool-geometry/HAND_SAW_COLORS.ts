import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";

/** Authored colors of a hand saw, which its author may replace. */
export const HAND_SAW_COLORS: Readonly<
  Record<AutoMovieArchetypeHandSaw.Colored, string>
> = {
  blade: "#b9bcc0",
  handle: "#8a5a35",
};
