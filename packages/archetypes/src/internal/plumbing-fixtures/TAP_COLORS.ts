import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";

/** Authored colors of a mixer tap, which its author may replace. */
export const TAP_COLORS: Readonly<
  Record<AutoMovieArchetypeTap.Colored, string>
> = {
  body: "#c9ccd1",
  lever: "#b9bcc0",
};
