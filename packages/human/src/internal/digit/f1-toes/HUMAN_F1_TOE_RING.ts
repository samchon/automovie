import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsRingtoe1 } from "../../kinematics/f1-joints/humanF1JointsRingtoe1";
import { humanF1JointsRingtoe2 } from "../../kinematics/f1-joints/humanF1JointsRingtoe2";
import { humanF1JointsRingtoeEnd } from "../../kinematics/f1-joints/humanF1JointsRingtoeEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

/**
 * f1's toe.ring tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 23 to 38 mm, 16 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.2 mm from it on average and at most 1.02 mm. 63 independent numbers.
 */
export const HUMAN_F1_TOE_RING: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.ring",
  centres: [humanF1JointsRingtoe1, humanF1JointsRingtoe2, humanF1JointsRingtoeEnd],
  halves: [5],
  up: humanF1PlacementDirection("toe.ring.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    [
      {
        stationMm: 23,
        depth: 1535,
        breadth: 1268,
        centre: [-340.5, 44],
        contour: {
          contacts: [242, 181.5, -88, -180.5],
          medians: [0.5003, 0.5003, 0.497, 0.4943],
          shoulders: [0.5001, 0.4999, 0.5003, 0.5004, 0.5019, 0.4997, 0.4984, 0.5001],
        },
      },
      {
        stationMm: 30.5,
        depth: 1332,
        breadth: 1277,
        centre: [-376, 89.5],
        contour: {
          contacts: [106.5, 155, -43.5, -135],
          medians: [0.495, 0.495, 0.4969, 0.4939],
          shoulders: [0.499, 0.5, 0.4989, 0.4998, 0.4997, 0.5, 0.5005, 0.4993],
        },
      },
      {
        stationMm: 38,
        depth: 969,
        breadth: 1110,
        centre: [-372.5, 152],
        contour: {
          contacts: [-35, -182.5, -112, -162.5],
          medians: [0.4914, 0.4994, 0.4998, 0.4945],
          shoulders: [0.4978, 0.5011, 0.5006, 0.5002, 0.5003, 0.4997, 0.5, 0.4981],
        },
      },
    ],
    41.13,
    100,
  ),
};
