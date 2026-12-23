import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { TABLE_TENNIS_TABLE_HEIGHT } from "./TABLE_TENNIS_TABLE_HEIGHT";
import { TABLE_TENNIS_TABLE_LENGTH } from "./TABLE_TENNIS_TABLE_LENGTH";
import { TABLE_TENNIS_TABLE_NET } from "./TABLE_TENNIS_TABLE_NET";
import { TABLE_TENNIS_TABLE_WIDTH } from "./TABLE_TENNIS_TABLE_WIDTH";

/**
 * What a table tennis table measures where its author says nothing, metres.
 *
 * The playing surface, its height, the net's height and how far its posts reach
 * outside the side lines are the ITTF Laws' (2.1.1 and 2.2.2). The top's
 * thickness, the legs, the net's mesh and band and its fittings are authored.
 *
 * `netDensity` is relative to the top's wood. Two layers of 0.6 mm string every
 * 11.5 mm fill a tenth of the sheet that they make, and nylon weighs twice what
 * the wood does; the sheet here is three times as thick.
 */
export const TABLE_TENNIS_TABLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeTableTennisTable.Shape, number>
> = {
  length: TABLE_TENNIS_TABLE_LENGTH,
  width: TABLE_TENNIS_TABLE_WIDTH,
  height: TABLE_TENNIS_TABLE_HEIGHT,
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
