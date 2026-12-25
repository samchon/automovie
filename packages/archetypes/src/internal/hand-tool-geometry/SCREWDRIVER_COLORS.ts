import type { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";

/** Authored colors of a screwdriver, which its author may replace. */
export const SCREWDRIVER_COLORS: Readonly<
  Record<AutoMovieArchetypeScrewdriver.Colored, string>
> = {
  shank: "#b9bcc0",
  handle: "#8a5a35",
};
