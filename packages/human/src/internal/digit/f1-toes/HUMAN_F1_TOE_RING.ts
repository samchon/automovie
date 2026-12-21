import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsRingtoe1 } from "../../kinematics/f1-joints/humanF1JointsRingtoe1";
import { humanF1JointsRingtoe2 } from "../../kinematics/f1-joints/humanF1JointsRingtoe2";
import { humanF1JointsRingtoeEnd } from "../../kinematics/f1-joints/humanF1JointsRingtoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsRingtoe1, humanF1JointsRingtoe2, humanF1JointsRingtoeEnd],
  halves: [5],
};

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
 * all sections). The original fit, before shaping the pads, placed the reference skin's cut vertices
 * 0.2 mm from it on average and at most 1.02 mm. 63 independent numbers.
 */
export const HUMAN_F1_TOE_RING: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.ring",
  ...path,
  up: humanF1PlacementDirection("toe.ring.up"),
  // The distal contacts estimate pad fullness while preserving the first
  // section at the web. The plantar contacts retain the support profile.
  // Signed distances from the toe hinge and transverse contacts in mm.
  ...buildHumanToeSketches(path, [
    [2.03, [4.27, 2.86], [-1.59, 6.78], [-11.08, -0.44], [-5.21, -5.9],
      [0.5001, 0.4999, 0.5003, 0.5004, 0.5019, 0.4997, 0.4984, 0.5001], [0.5003, 0.5003, 0.497, 0.4943]],
    [9.53, [4.3, 1.96], [-1.51, 7.43], [-10.42, 0.46], [-4.41, -5.64],
      [0.499, 0.5, 0.4989, 0.4998, 0.4997, 0.5, 0.5005, 0.4993], [0.495, 0.495, 0.4969, 0.4939]],
    [17.03, [3.77, 1.17], [-3.8, 7.47], [-7.72, 0.4], [-3.6, -4.43],
      [0.4978, 0.5011, 0.5006, 0.5002, 0.5003, 0.4997, 0.5, 0.4981], [0.4914, 0.4994, 0.4998, 0.4945]],
  ], 20.16),
};
