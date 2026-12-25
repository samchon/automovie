import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";

/** Each line's color where its author says nothing. */
export const CORD_LOOKS: Readonly<
  Record<
    AutoMovieArchetypeCord.Model,
    Readonly<{ color: string }>
  >
> = {
  rope: { color: "#c9a96e" },
  lace: { color: "#f1f1ee" },
};
