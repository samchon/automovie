import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";

/** Authored colors of a bathroom fixture, which its author may replace. */
export const SANITARY_COLORS: Readonly<
  Record<AutoMovieArchetypeSanitary.Colored, string>
> = {
  body: "#eef0ee",
  bowl: "#c3c6c9",
  worktop: "#b8b1a4",
  cabinet: "#e6e2d8",
  fittings: "#c9ccd1",
  lever: "#b9bcc0",
  ring: "#eef0ee",
  lid: "#eef0ee",
  flush: "#c9ccd1",
  seat: "#d8d4cc",
};
