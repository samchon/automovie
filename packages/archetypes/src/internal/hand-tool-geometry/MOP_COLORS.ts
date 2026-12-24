import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";

/** Authored colors of a flat mop, which its author may replace. */
export const MOP_COLORS: Readonly<
  Record<AutoMovieArchetypeMop.Colored, string>
> = {
  pad: "#d9dde2",
  joint: "#3f6fb0",
  shaft: "#b98d5b",
};
