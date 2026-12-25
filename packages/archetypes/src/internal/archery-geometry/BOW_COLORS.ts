import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/** Authored colors of the bows' parts, which its author may replace. */
export const BOW_COLORS: Readonly<
  Record<AutoMovieArchetypeBow.Colored, string>
> = {
  riser: "#8a5a2b",
  limbs: "#a8743f",
  stock: "#7a5230",
  steel: "#55595f",
  nock: "#c9a227",
  string: "#e8e1cf",
};
