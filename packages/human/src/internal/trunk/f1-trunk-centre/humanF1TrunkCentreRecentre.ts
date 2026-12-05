import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre } from "@automovie/interface";
import type { AutoMovieHumanF1TrunkCentre } from "../../../generation/AutoMovieHumanF1TrunkCentre";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicRecentreAxis } from "../../conic/conic-recentre/humanConicRecentreAxis";
import { humanConicRecentreShift } from "../../conic/conic-recentre/humanConicRecentreShift";
import { humanF1TrunkCentreLine } from "./humanF1TrunkCentreLine";
import { AutoMovieHumanF1Trunk } from "../../native-body/AutoMovieHumanF1Trunk";


type IRecentred = AutoMovieHumanF1TrunkCentre.IRecentred;

/**
 * A family re-expressed about a centre line: its knot values by `AutoMovieHumanConicRecentre.shift`, which admits both sections at
 * every knot and every middle and refuses a move the section model cannot make, and its path by
 * `AutoMovieHumanConicRecentre.axis`. The wall is the stored wall: the same world points at every station, because the natural cubic is
 * linear in its knot values. A closed tip and the reliefs are not carried: a tip shrinks about the path point and a relief's window is
 * a rectangle of the chart, so both are laid again on this wall.
 *
 * @evidence contracts/development/implementation.md#principled-implementation An exact adapter: coordinates about a moved origin are the coordinates less the move, on a path moved by the same line.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One `shift` and one `axis` on one line.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Every refusal of `shift` is passed on; no value is rounded or clamped.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in fields times knots beside `shift`'s own admission.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The line is computed once when the caller gives none and serves both the values and the path.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh rows; the path retains the base path and two knot-sized splines.
 */
export function humanF1TrunkCentreRecentre(family: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanF1Trunk, origin: IAutoMovieHumanConicRecentre.ILine = humanF1TrunkCentreLine(
  family,
)): IRecentred {
  return {
    line: origin,
    knots: family.knots,
    layout: family.layout,
    values: humanConicRecentreShift(family, origin),
    axis: humanConicRecentreAxis(
      humanConicLoftAxis(family),
      family.knots,
      origin,
    ),
  };
}
