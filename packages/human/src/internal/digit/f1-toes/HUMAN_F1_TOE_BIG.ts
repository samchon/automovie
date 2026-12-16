import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsBigtoe1 } from "../../kinematics/f1-joints/humanF1JointsBigtoe1";
import { humanF1JointsBigtoe2 } from "../../kinematics/f1-joints/humanF1JointsBigtoe2";
import { humanF1JointsBigtoeEnd } from "../../kinematics/f1-joints/humanF1JointsBigtoeEnd";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";

/**
 * f1's toe.big tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 21 to 53 mm, 33 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.11 mm from it on average and at most 0.58 mm. 65 independent numbers.
 */
export const HUMAN_F1_TOE_BIG: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.big",
  centres: [humanF1JointsBigtoe1, humanF1JointsBigtoe2, humanF1JointsBigtoeEnd],
  halves: [5],
  up: humanF1PlacementDirection("toe.big.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    [
      {
        stationMm: 21,
        depth: 2227,
        breadth: 2355,
        centre: [-418.5, -182.5],
        contour: {
          contacts: [-75.5, -245.5, -305.5, -410.5],
          shoulders: [0.4309, 0.4596, 0.503, 0.5015],
        },
      },
      {
        stationMm: 31,
        depth: 2193,
        breadth: 2584,
        centre: [-452.5, -186],
        contour: {
          contacts: [-264, -312.5, -180, -248.5],
          shoulders: [0.4408, 0.4311, 0.5131, 0.3764],
        },
      },
      {
        stationMm: 37,
        depth: 1999,
        breadth: 2547,
        centre: [-482.5, -166.5],
        contour: {
          contacts: [-374.5, -228.5, -161.5, -49.5],
          shoulders: [0.4703, 0.3978, 0.5546, 0.3487],
        },
      },
      {
        stationMm: 43,
        depth: 1934,
        breadth: 2455,
        centre: [-408, -143.5],
        contour: {
          contacts: [97.5, 11, -400.5, -119],
          shoulders: [0.2395, 0.4794, 0.4157, 0.4349],
        },
      },
      {
        stationMm: 53,
        depth: 1532,
        breadth: 1645,
        centre: [-89, -133.5],
        contour: {
          contacts: [291.5, 23, -301.5, -238],
          shoulders: [0.2682, 0.5619, 0.4009, 0.4347],
        },
      },
    ],
    56.13,
    100,
  ),
};
