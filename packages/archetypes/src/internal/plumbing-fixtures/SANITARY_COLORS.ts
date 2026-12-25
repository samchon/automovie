import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";

/** Authored colors of a bathroom fixture, which its author may replace. */
export const SANITARY_COLORS: Readonly<
  Record<AutoMovieArchetypeSanitary.Colored, string>
> = {
  body: "#eef0ee",
  fittings: "#c9ccd1",
  lever: "#b9bcc0",
  ring: "#eef0ee",
  lid: "#eef0ee",
  flush: "#c9ccd1",
  seat: "#d8d4cc",
};
