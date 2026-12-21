import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsLittletoe1 } from "../../kinematics/f1-joints/humanF1JointsLittletoe1";
import { humanF1JointsLittletoe2 } from "../../kinematics/f1-joints/humanF1JointsLittletoe2";
import { humanF1JointsLittletoeEnd } from "../../kinematics/f1-joints/humanF1JointsLittletoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsLittletoe1, humanF1JointsLittletoe2, humanF1JointsLittletoeEnd],
  halves: [5],
};

/**
 * f1's toe.little tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 20 to 30 mm, 11 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.14 mm from it on average and at most 0.54 mm. 63 independent numbers.
 */
export const HUMAN_F1_TOE_LITTLE: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.little",
  ...path,
  up: humanF1PlacementDirection("toe.little.up"),
  // Signed distances from the toe hinge and transverse contacts in mm.
  ...buildHumanToeSketches(path, [
    [4.82, [4.88, 0.23], [-3.05, 4.87], [-9.6, -0.4], [-2.92, -7.18],
      [0.5, 0.5, 0.5, 0.5, 0.5, 0.4999, 0.4998, 0.4998], [0.4994, 0.4996, 0.4993, 0.4983]],
    [9.82, [3.82, -0.22], [-4.23, 4.93], [-8.74, 0.08], [-3.45, -6.2],
      [0.4999, 0.5, 0.5, 0.5, 0.5, 0.4999, 0.5002, 0.5002], [0.4993, 0.4996, 0.4993, 0.4988]],
    [14.82, [1.78, -0.45], [-3.57, 4.2], [-6.72, 0.53], [-3.47, -4.67],
      [0.4995, 0.5, 0.5, 0.5, 0.5, 0.4999, 0.5002, 0.4998], [0.499, 0.4998, 0.4996, 0.4974]],
  ], 18.45),
};
