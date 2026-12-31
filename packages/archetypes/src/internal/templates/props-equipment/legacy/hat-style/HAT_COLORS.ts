import type { AutoMovieArchetypeHat } from "../../../../../templates/props/AutoMovieArchetypeHat";

/** Authored color of each hat; no product was matched. */
export const HAT_COLORS: Readonly<
  Record<AutoMovieArchetypeHat.Style, Readonly<Record<AutoMovieArchetypeHat.Colored, string>>>
> = {
  brimHat: { hat: "#3a3d42" },
  baseballCap: { hat: "#27496d" },
  beanie: { hat: "#7a3b3b" },
};
