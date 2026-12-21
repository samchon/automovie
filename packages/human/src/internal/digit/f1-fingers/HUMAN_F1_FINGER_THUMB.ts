import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsThumb1 } from "../../kinematics/f1-joints/humanF1JointsThumb1";
import { humanF1JointsThumb2 } from "../../kinematics/f1-joints/humanF1JointsThumb2";
import { humanF1JointsThumb3 } from "../../kinematics/f1-joints/humanF1JointsThumb3";
import { humanF1JointsThumbEnd } from "../../kinematics/f1-joints/humanF1JointsThumbEnd";
import { buildHumanHandSketches } from "../../limbs/distal-wall/buildHumanHandSketches";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";
import { HUMAN_F1_HAND_SKETCHES } from "../../native-body/f1/HUMAN_F1_HAND_SKETCHES";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsThumb1, humanF1JointsThumb2, humanF1JointsThumb3, humanF1JointsThumbEnd],
  halves: [5,5],
};

/**
 * f1's finger.thumb tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 43 to 92 mm, 50 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.1 mm from it on average and at most 0.74 mm. 78 independent numbers.
 */
export const HUMAN_F1_FINGER_THUMB: IAutoMovieHumanConicLoft.IFamily = {
  name: "finger.thumb",
  ...path,
  up: humanF1PlacementDirection("finger.thumb.up"),
  // The thumb's ray: from the carpometacarpal joint, through the thenar, to the tip. ESTIMATE: the four sections to 38 mm follow the hand's
  // own skin along this path, proud of it on the radial and palmar sides, where the hand's wall ends in a corner at the metacarpophalangeal
  // joint, and inside it toward the palm and the first web; `HUMAN_F1_DIGIT_ROOTS` registers them on the person's hand. The section
  // fitted at 43 mm crossed the web and is left out.
  ...buildHumanHandSketches(path, HUMAN_F1_HAND_SKETCHES["finger.thumb"]!),
};
