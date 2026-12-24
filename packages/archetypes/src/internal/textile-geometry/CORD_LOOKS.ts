import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";

/** Each line's color, and how its ends are held, where its author says nothing. */
export const CORD_LOOKS: Readonly<
  Record<
    AutoMovieArchetypeCord.Model,
    Readonly<{ color: string; grip: "power" | "precision" }>
  >
> = {
  rope: { color: "#c9a96e", grip: "power" },
  lace: { color: "#f1f1ee", grip: "precision" },
};
