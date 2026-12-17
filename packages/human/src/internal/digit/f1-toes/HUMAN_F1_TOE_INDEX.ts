import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsIndextoe1 } from "../../kinematics/f1-joints/humanF1JointsIndextoe1";
import { humanF1JointsIndextoe2 } from "../../kinematics/f1-joints/humanF1JointsIndextoe2";
import { humanF1JointsIndextoeEnd } from "../../kinematics/f1-joints/humanF1JointsIndextoeEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

/**
 * f1's toe.index tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 25 to 53 mm, 29 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.07 mm from it on average and at most 0.28 mm. 65 independent numbers.
 */
export const HUMAN_F1_TOE_INDEX: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.index",
  centres: [humanF1JointsIndextoe1, humanF1JointsIndextoe2, humanF1JointsIndextoeEnd],
  halves: [5],
  up: humanF1PlacementDirection("toe.index.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    [
      {
        stationMm: 25,
        depth: 1932,
        breadth: 1529,
        centre: [-498, -28.5],
        contour: {
          contacts: [-117.5, -89, -264.5, 281],
          shoulders: [0.4644, 0.5503, 0.5106, 0.3877],
        },
      },
      {
        stationMm: 33,
        depth: 1764,
        breadth: 1587,
        centre: [-380, -21.5],
        contour: {
          contacts: [32.5, -42, -53.5, 111],
          shoulders: [0.4131, 0.4981, 0.4375, 0.4248],
        },
      },
      {
        stationMm: 39,
        depth: 1613,
        breadth: 1635,
        centre: [-338.5, -17.5],
        contour: {
          contacts: [0.5, -60.5, 68.5, 3.5],
          shoulders: [0.4428, 0.4803, 0.4492, 0.4355],
        },
      },
      {
        stationMm: 47,
        depth: 1409,
        breadth: 1682,
        centre: [-311.5, -8],
        contour: {
          contacts: [4, -5.5, 66, 14.5],
          shoulders: [0.4007, 0.4884, 0.5049, 0.4082],
        },
      },
      {
        stationMm: 53,
        depth: 1143,
        breadth: 1476,
        centre: [-128.5, 33],
        contour: {
          contacts: [-35, -72.5, -43, -78.5],
          shoulders: [0.3773, 0.4403, 0.5438, 0.3382],
        },
      },
    ],
    56.63,
    100,
  ),
};
