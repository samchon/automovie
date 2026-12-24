import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";

/** The authored colours of a fare gate; none was measured. */
export const TURNSTILE_COLORS: Readonly<
  Record<AutoMovieArchetypeTurnstile.Colored, string>
> = {
  cabinets: "#b9bec4",
  plinths: "#3a3e43",
  lids: "#22252a",
  reader: "#2f6fb0",
  fittings: "#55595f",
  arms: "#c9ced3",
  posts: "#8f959b",
  leaves: "#d6e6ef",
};
