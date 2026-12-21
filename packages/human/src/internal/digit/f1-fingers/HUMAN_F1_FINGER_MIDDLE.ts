import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsMiddle1 } from "../../kinematics/f1-joints/humanF1JointsMiddle1";
import { humanF1JointsMiddle2 } from "../../kinematics/f1-joints/humanF1JointsMiddle2";
import { humanF1JointsMiddle3 } from "../../kinematics/f1-joints/humanF1JointsMiddle3";
import { humanF1JointsMiddleEnd } from "../../kinematics/f1-joints/humanF1JointsMiddleEnd";
import { buildHumanHandSketches } from "../../limbs/distal-wall/buildHumanHandSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";
import { HUMAN_F1_HAND_SKETCHES } from "../../native-body/f1/HUMAN_F1_HAND_SKETCHES";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsMiddle1, humanF1JointsMiddle2, humanF1JointsMiddle3, humanF1JointsMiddleEnd],
  halves: [5,5],
};

/**
 * f1's finger.middle tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 21 to 89 mm, 69 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.07 mm from it on average and at most 0.57 mm. 104 independent numbers.
 */
export const HUMAN_F1_FINGER_MIDDLE: IAutoMovieHumanConicLoft.IFamily = {
  name: "finger.middle",
  ...path,
  up: humanF1PlacementDirection("finger.middle.up"),
  ...buildHumanHandSketches(path, HUMAN_F1_HAND_SKETCHES["finger.middle"]!),
};
