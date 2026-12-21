import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsIndextoe1 } from "../../kinematics/f1-joints/humanF1JointsIndextoe1";
import { humanF1JointsIndextoe2 } from "../../kinematics/f1-joints/humanF1JointsIndextoe2";
import { humanF1JointsIndextoeEnd } from "../../kinematics/f1-joints/humanF1JointsIndextoeEnd";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";
import { HUMAN_F1_TOE_SKETCHES } from "./HUMAN_F1_TOE_SKETCHES";

const sketch = HUMAN_F1_TOE_SKETCHES["toe.index"]!;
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
 * all sections). The original fit, before shaping the pads, placed the reference skin's cut vertices
 * 0.07 mm from it on average and at most 0.28 mm. 65 independent numbers.
 */
export const HUMAN_F1_TOE_INDEX: IAutoMovieHumanConicLoft.IFamily = {
  name: "toe.index",
  ...path,
  up: humanF1PlacementDirection("toe.index.up"),
  ...buildHumanToeSketches(path, sketch.rows, sketch.poleOffsetMm),
};
