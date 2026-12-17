import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsMiddletoe1 } from "../../kinematics/f1-joints/humanF1JointsMiddletoe1";
import { humanF1JointsMiddletoe2 } from "../../kinematics/f1-joints/humanF1JointsMiddletoe2";
import { humanF1JointsMiddletoeEnd } from "../../kinematics/f1-joints/humanF1JointsMiddletoeEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

/**
 * f1's toe.middle tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 24 to 44 mm, 21 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.15 mm from it on average and at most 0.74 mm. 63 independent numbers.
 */
export const HUMAN_F1_TOE_MIDDLE: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.middle",
  centres: [humanF1JointsMiddletoe1, humanF1JointsMiddletoe2, humanF1JointsMiddletoeEnd],
  halves: [5],
  up: humanF1PlacementDirection("toe.middle.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    [
      {
        stationMm: 24,
        depth: 1696,
        breadth: 1275,
        centre: [-266, 6.5],
        contour: {
          contacts: [141.5, 164, 24.5, -31],
          medians: [0.4735, 0.497, 0.473, 0.4223],
          shoulders: [0.4855, 0.5009, 0.4994, 0.5053, 0.5243, 0.5047, 0.4968, 0.4841],
        },
      },
      {
        stationMm: 34,
        depth: 1428,
        breadth: 1377,
        centre: [-260, 12.5],
        contour: {
          contacts: [99.5, 13, -84.5, -238],
          medians: [0.4768, 0.4729, 0.4719, 0.4824],
          shoulders: [0.5016, 0.5026, 0.4978, 0.4978, 0.496, 0.4997, 0.4997, 0.4979],
        },
      },
      {
        stationMm: 44,
        depth: 1062,
        breadth: 1200,
        centre: [-147, -11],
        contour: {
          contacts: [77, -4, -43, -53],
          medians: [0.4585, 0.4837, 0.4913, 0.426],
          shoulders: [0.4902, 0.498, 0.4977, 0.5021, 0.4995, 0.4895, 0.4951, 0.4887],
        },
      },
    ],
    47.63,
    100,
  ),
};
