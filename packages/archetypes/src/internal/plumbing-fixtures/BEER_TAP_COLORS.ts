import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";

/** Authored colors of a beer tower, which its author may replace. */
export const BEER_TAP_COLORS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Colored, string>
> = {
  tower: "#c9ccd1",
  faucets: "#c9ccd1",
};
