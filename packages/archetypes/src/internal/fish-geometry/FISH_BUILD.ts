import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";

/** A trout's build; no specimen was measured, and every value is a choice that its author may replace. */
export const FISH_BUILD: AutoMovieArchetypeFish.IBuild = {
  // Five hinges bent this far curl the body past a half turn, as a startled
  // fish's does.
  bend: 45,
  finBeat: 45,
  dorsal: 2,
  dorsalPeak: 0.3,
  pectoralRoot: 0.5,
  sides: 8,
};
