import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";

/** Authored colors of a broom, which its author may replace. */
export const BROOM_COLORS: Readonly<
  Record<AutoMovieArchetypeBroom.Colored, string>
> = {
  head: "#b98d5b",
  bristles: "#c9a24a",
  shaft: "#b98d5b",
};
