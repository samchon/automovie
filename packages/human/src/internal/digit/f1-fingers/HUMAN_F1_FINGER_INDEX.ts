import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsIndex1 } from "../../kinematics/f1-joints/humanF1JointsIndex1";
import { humanF1JointsIndex2 } from "../../kinematics/f1-joints/humanF1JointsIndex2";
import { humanF1JointsIndex3 } from "../../kinematics/f1-joints/humanF1JointsIndex3";
import { humanF1JointsIndexEnd } from "../../kinematics/f1-joints/humanF1JointsIndexEnd";
import { buildHumanHandSketches } from "../../limbs/distal-wall/buildHumanHandSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";
import { HUMAN_F1_HAND_SKETCHES } from "../../native-body/f1/HUMAN_F1_HAND_SKETCHES";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsIndex1, humanF1JointsIndex2, humanF1JointsIndex3, humanF1JointsIndexEnd],
  halves: [5,5],
};

/**
 * f1's finger.index tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 18 to 81 mm, 64 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.11 mm from it on average and at most 0.89 mm. 65 independent numbers.
 */
export const HUMAN_F1_FINGER_INDEX: IAutoMovieHumanConicLoft.IFamily = {
  name: "finger.index",
  ...path,
  up: humanF1PlacementDirection("finger.index.up"),
  ...buildHumanHandSketches(path, HUMAN_F1_HAND_SKETCHES["finger.index"]!),
};
