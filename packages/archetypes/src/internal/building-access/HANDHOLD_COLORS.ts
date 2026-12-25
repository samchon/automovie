import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";

/** Authored colors of a handhold; none was matched to a product. */
export const HANDHOLD_COLORS: Readonly<
  Record<AutoMovieArchetypeHandhold.Colored, string>
> = {
  pole: "#d9c21a",
  rail: "#b9bec4",
  strap: "#1d1d1d",
};
