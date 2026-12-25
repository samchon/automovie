import type { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";

/** Authored colors of a shovel, which its author may replace. */
export const SHOVEL_COLORS: Readonly<
  Record<AutoMovieArchetypeShovel.Colored, string>
> = {
  blade: "#6c7076",
  shaft: "#b98d5b",
  grip: "#b98d5b",
};
