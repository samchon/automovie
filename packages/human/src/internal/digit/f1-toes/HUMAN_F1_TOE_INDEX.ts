import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsIndextoe1 } from "../../kinematics/f1-joints/humanF1JointsIndextoe1";
import { humanF1JointsIndextoe2 } from "../../kinematics/f1-joints/humanF1JointsIndextoe2";
import { humanF1JointsIndextoeEnd } from "../../kinematics/f1-joints/humanF1JointsIndextoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsIndextoe1, humanF1JointsIndextoe2, humanF1JointsIndextoeEnd],
  halves: [5],
};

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
  ...path,
  up: humanF1PlacementDirection("toe.index.up"),
  // Signed distances from the toe hinge and transverse contacts in mm.
  ...buildHumanToeSketches(path, [
    [-3.92, [4.68, -1.46], [-5.87, 7.36], [-14.64, -2.93], [-2.17, -7.93],
      [0.4644, 0.5503, 0.5106, 0.3877]],
    [4.08, [5.02, 0.11], [-4.22, 7.72], [-12.62, -0.75], [-2.69, -8.15],
      [0.4131, 0.4981, 0.4375, 0.4248]],
    [10.08, [4.68, -0.17], [-3.99, 8], [-11.45, 0.51], [-3.35, -8.35],
      [0.4428, 0.4803, 0.4492, 0.4355]],
    [18.08, [3.93, -0.04], [-3.17, 8.33], [-10.16, 0.58], [-2.97, -8.49],
      [0.4007, 0.4884, 0.5049, 0.4082]],
    [24.08, [4.43, -0.02], [-2.01, 7.71], [-7, -0.1], [-2.07, -7.05],
      [0.3773, 0.4403, 0.5438, 0.3382]],
  ], 27.71),
};
