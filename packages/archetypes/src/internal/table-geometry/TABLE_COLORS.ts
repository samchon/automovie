import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

/** Authored colors of a table, which its author may replace. */
export const TABLE_COLORS: Readonly<
  Record<AutoMovieArchetypeTable.Colored, string>
> = {
  top: "#a9825a",
  legs: "#a9825a",
  pedestals: "#a9825a",
  base: "#d9d5cc",
};
