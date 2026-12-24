import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";

/** Authored colors of a folding knife, which its author may replace. */
export const FOLDING_KNIFE_COLORS: Readonly<
  Record<AutoMovieArchetypeFoldingKnife.Colored, string>
> = {
  blade: "#c9ccd0",
  pivot: "#c9ccd0",
  handle: "#3b3430",
};
