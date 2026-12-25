import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";

/**
 * The table tennis net's height above the playing surface, and its posts'
 * reach outside the side lines, metres: ITTF Law 2.2.2, 15.25 cm.
 */
const TABLE_TENNIS_TABLE_NET: number = 0.1525;

/**
 * What a table tennis table measures where its author says nothing, metres.
 *
 * The playing surface, its height, the net's height and how far its posts reach
 * outside the side lines are the ITTF Laws' (2.1.1 and 2.2.2). The top's
 * thickness, the legs, the net's mesh and band and its fittings are estimated.
 *
 * `netDensity` is relative to the top's wood. Two layers of 0.6 mm string every
 * 11.5 mm fill a tenth of the sheet that they make, and nylon weighs twice what
 * the wood does; the sheet here is three times as thick.
 */
export const TABLE_TENNIS_TABLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeTableTennisTable.Shape, number>
> = {
  /** The table tennis playing surface's length, metres: ITTF Law 2.1.1, 2.74 m. */
  length: 2.74,
  /** The table tennis playing surface's width, metres: ITTF Law 2.1.1, 1.525 m. */
  width: 1.525,
  /**
   * The table tennis playing surface's height above the floor, metres: ITTF Law
   * 2.1.1, 76 cm.
   */
  height: 0.76,
  net: TABLE_TENNIS_TABLE_NET,
  overhang: TABLE_TENNIS_TABLE_NET,
  netThickness: 0.004,
  netBand: 0.012,
  netMesh: 0.0115,
  twine: 0.0006,
  netDensity: 0.07,
  post: 0.008,
  clamp: 0.06,
  clampWidth: 0.04,
  clampThickness: 0.006,
  top: 0.025,
  leg: 0.05,
  inset: 0.1,
};
