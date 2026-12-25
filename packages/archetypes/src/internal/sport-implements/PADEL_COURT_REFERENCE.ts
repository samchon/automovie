import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";

/**
 * What a padel court measures where its author says nothing, metres.
 *
 * The International Padel Federation's Regulations of the Padel Game, revision
 * of 1 January 2017
 * (https://www.lta.org.uk/490bb5/siteassets/compete/padel/file/rules-of-padel.pdf),
 * give the court, a net 0.88 m high at its middle and 0.92 m at its ends under
 * a band of 5 to 6.3 cm, posts of at most 1.05 m, walls of 3 m and then 2 m for
 * 2 m each, a fence to 4 m at the ends and to 3 m between them (variant 1), one
 * opening a side of at most 2 by 2.2 m, wire of 1.6 to 3 mm and a mesh whose
 * diagonal is 5 to 7.08 cm. Inside those ranges, and for the glass, the frame,
 * the net's own mesh and both densities, the figures are estimated.
 *
 * A density is relative to the glass. Two crossed layers of 2.5 mm steel wire
 * every 5 cm fill 1/13 of the sheet that they make, and steel weighs three times
 * what glass does.
 */
export const PADEL_COURT_REFERENCE: Readonly<
  Record<AutoMovieArchetypePadelCourt.Shape, number>
> = {
  /** The padel court playing area's length, metres: FIP Rules of Padel, 20 m. */
  length: 20,
  /** The padel court playing area's width, metres: FIP Rules of Padel, 10 m. */
  width: 10,
  /** The padel net's height at its centre, metres: FIP Rules of Padel, 0.88 m. */
  net: 0.88,
  netEnd: 0.92,
  netBand: 0.05,
  netBandThickness: 0.006,
  netMesh: 0.045,
  twine: 0.003,
  post: 0.06,
  postHeight: 1,
  /**
   * The padel court back walls' and first side panels' height, metres: FIP
   * Rules of Padel, 3 m.
   */
  wall: 3,
  /** The padel court second side panels' height, metres: FIP Rules of Padel, 2 m. */
  step: 2,
  panel: 2,
  sheet: 0.012,
  fence: 3,
  endFence: 4,
  openingWidth: 2,
  openingHeight: 2.2,
  mesh: 0.05,
  wire: 0.0025,
  frame: 0.08,
  netDensity: 0.05,
  fenceDensity: 0.25,
};
