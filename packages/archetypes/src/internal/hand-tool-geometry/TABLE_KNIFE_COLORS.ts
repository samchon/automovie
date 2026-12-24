import type { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";

/** Authored colors of a table knife, which its author may replace. */
export const TABLE_KNIFE_COLORS: Readonly<
  Record<AutoMovieArchetypeTableKnife.Colored, string>
> = {
  blade: "#b9bcc0",
  handle: "#8a5a35",
};
