import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";

/**
 * What a squash court measures where its author says nothing, metres: the World
 * Squash Federation's singles court, with walls and a tin of estimated
 * thickness.
 */
export const SQUASH_COURT_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSquashCourt.Shape, number>
> = {
  /** The squash court floor's length, metres: WSF singles court, 9750 mm. */
  length: 9.75,
  /** The squash court floor's width, metres: WSF singles court, 6400 mm. */
  width: 6.4,
  /** The squash court front wall's out line, metres: WSF, 4570 mm. */
  front: 4.57,
  /** The squash court back wall's out line, metres: WSF, 2130 mm. */
  back: 2.13,
  /** The squash court tin's top, metres: WSF, 480 mm. */
  tin: 0.48,
  tinDepth: 0.02,
  /** The squash court short line's distance from the front wall, metres: WSF, 5440 mm. */
  short: 5.44,
  thickness: 0.1,
};
