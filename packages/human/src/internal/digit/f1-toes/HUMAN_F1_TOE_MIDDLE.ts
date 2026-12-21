import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsMiddletoe1 } from "../../kinematics/f1-joints/humanF1JointsMiddletoe1";
import { humanF1JointsMiddletoe2 } from "../../kinematics/f1-joints/humanF1JointsMiddletoe2";
import { humanF1JointsMiddletoeEnd } from "../../kinematics/f1-joints/humanF1JointsMiddletoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsMiddletoe1, humanF1JointsMiddletoe2, humanF1JointsMiddletoeEnd],
  halves: [5],
};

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
 * all sections). The original fit, before shaping the pads, placed the reference skin's cut vertices
 * 0.15 mm from it on average and at most 0.74 mm. 63 independent numbers.
 */
export const HUMAN_F1_TOE_MIDDLE: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.middle",
  ...path,
  up: humanF1PlacementDirection("toe.middle.up"),
  // The distal contacts estimate pad fullness while preserving the first
  // section at the web. The plantar contacts retain the support profile.
  // Signed distances from the toe hinge and transverse contacts in mm.
  ...buildHumanToeSketches(path, [
    [0.69, [5.82, 1.48], [-1.02, 6.44], [-11.14, 0.31], [-2.97, -6.31],
      [0.4855, 0.5009, 0.4994, 0.5053, 0.5243, 0.5047, 0.4968, 0.4841], [0.4735, 0.497, 0.473, 0.4223]],
    [10.69, [5.94, 1.12], [-1.77, 7.11], [-9.74, -0.72], [-4.28, -6.86],
      [0.5016, 0.5026, 0.4978, 0.4978, 0.496, 0.4997, 0.4997, 0.4979], [0.4768, 0.4729, 0.4719, 0.4824]],
    [20.69, [5.64, 0.66], [-0.61, 6.24], [-6.78, -0.54], [-1.1, -6.46],
      [0.4902, 0.498, 0.4977, 0.5021, 0.4995, 0.4895, 0.4951, 0.4887], [0.4585, 0.4837, 0.4913, 0.426]],
  ], 24.32),
};
