import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * The sizes of a safe until its author states others.
 *
 * The walls, the shelves, the door's swing, the handle and the dial are
 * authored: the catalogue gives none of them.
 *
 * @reference AMSEC, gun safe catalogue 2022, BFX6030,
 *   https://s3.amazonaws.com/s3-absupply-net/pdf/amsec/amsec-gs-catalog-2022.pdf:
 *   59 1/4 by 30 by 26 in outside, a door clearance of 51 3/4 by 22 5/16 in, a
 *   door 4 3/4 in thick and 1081 lb.
 */
export const SAFE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSafe.Dimension, number>
> = {
  height: 59.25 * INCH,
  width: 30 * INCH,
  depth: 26 * INCH,
  clearHeight: 51.75 * INCH,
  clearWidth: (22 + 5 / 16) * INCH,
  door: 4.75 * INCH,
  wall: 0.05,
  shelfThickness: 0.015,
  swing: 110,
  handleHeight: 0.9,
  handleInset: 0.16,
  handleLength: 0.16,
  handleDiameter: 0.02,
  handleClearance: 0.05,
  handleTurn: 90,
  dialHeight: 1.1,
  dialDiameter: 0.08,
  dialDepth: 0.03,
  dialTurn: 1440,
  mass: 1081 * AutoMovieArchetypeUnits.POUND,
};
