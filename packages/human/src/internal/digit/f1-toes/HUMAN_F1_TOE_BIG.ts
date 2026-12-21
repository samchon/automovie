import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsBigtoe1 } from "../../kinematics/f1-joints/humanF1JointsBigtoe1";
import { humanF1JointsBigtoe2 } from "../../kinematics/f1-joints/humanF1JointsBigtoe2";
import { humanF1JointsBigtoeEnd } from "../../kinematics/f1-joints/humanF1JointsBigtoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsBigtoe1, humanF1JointsBigtoe2, humanF1JointsBigtoeEnd],
  halves: [5],
};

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
 * all sections). The original fit, before shaping the pads, placed the reference skin's cut vertices
 * 0.11 mm from it on average and at most 0.58 mm. 65 independent numbers.
 */
export const HUMAN_F1_TOE_BIG: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.big",
  ...path,
  up: humanF1PlacementDirection("toe.big.up"),
  // The distal contacts estimate pad fullness while preserving the first
  // section at the web. The plantar contacts retain the support profile.
  // Signed distances from the toe hinge and transverse contacts in mm.
  ...buildHumanToeSketches(path, [
    [-7.76, [6.95, -2.58], [-6.64, 9.95], [-15.32, -4.88], [-8.29, -13.6],
      [0.4309, 0.4596, 0.503, 0.5015]],
    [2.24, [7.54, -4.5], [-7.1, 11.06], [-15.49, -3.66], [-6.46, -14.78],
      [0.4408, 0.4311, 0.5131, 0.3764]],
    [8.24, [6.77, -5.41], [-6.31, 11.17], [-14.82, -3.28], [-4.52, -14.5],
      [0.4703, 0.3978, 0.5546, 0.3487]],
    [14.24, [7.19, -0.46], [-3.17, 11.14], [-13.75, -5.44], [-4.47, -14.01],
      [0.2395, 0.4794, 0.4157, 0.4349]],
    [24.24, [7.97, 1.58], [-0.06, 7.69], [-8.55, -4.35], [-2.67, -10.36],
      [0.2682, 0.5619, 0.4009, 0.4347]],
  ], 27.37),
};
