import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

/** The glove's thickness lying on its back, metres, by kind: estimates. */
export const GLOVE_THICKNESS: Readonly<
  Record<AutoMovieArchetypeGlove.Kind, number>
> = {
  fielder: 0.07,
  catcher: 0.09,
};
