import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/** Authored colors of a showcase, which its author may replace. */
export const SHOWCASE_COLORS: Readonly<
  Record<AutoMovieArchetypeShowcase.Colored, string>
> = {
  base: "#5a4a3c",
  frame: "#b9bcc2",
  glass: "#d9e4e8",
};
