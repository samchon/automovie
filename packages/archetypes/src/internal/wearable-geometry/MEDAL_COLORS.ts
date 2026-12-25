import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";

/** Authored colors of a medal, which its author may replace. */
export const MEDAL_COLORS: Readonly<
  Record<AutoMovieArchetypeMedal.Colored, string>
> = {
  ribbon: "#1f4fa3",
  disc: "#c9a227",
};
