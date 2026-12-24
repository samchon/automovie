import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";

/** Authored colors of a wristwatch, which its author may replace. */
export const WATCH_COLORS: Readonly<
  Record<AutoMovieArchetypeWatch.Colored, string>
> = {
  case: "#b9bcc0",
  strap: "#2c2f33",
  buckle: "#b9bcc0",
  crown: "#8f9399",
  hands: "#1d1f22",
};
