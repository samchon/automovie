import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/**
 * Racket head thickness in metres. Padel uses the FIP overall limit. Other
 * values are provisional.
 */
export const RACKET_THICKNESS: Readonly<
  Record<AutoMovieArchetypeRacket.Kind, number>
> = {
  tennis: 0.024,
  badminton: 0.008,
  squash: 0.02,
  tableTennis: 0.012,
  padel: 0.038,
};
