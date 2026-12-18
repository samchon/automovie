import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/** Flat racket head colour by kind in sRGB. */
export const RACKET_HEAD_COLORS: Readonly<
  Record<AutoMovieArchetypeRacket.Kind, string>
> = {
  tennis: "#c9ccd1",
  badminton: "#c9ccd1",
  squash: "#c9ccd1",
  tableTennis: "#b22222",
  padel: "#383f4e",
};
