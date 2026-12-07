import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanF1JointsIndextoe1 } from "../../kinematics/f1-joints/humanF1JointsIndextoe1";
import { humanF1JointsIndextoe2 } from "../../kinematics/f1-joints/humanF1JointsIndextoe2";
import { humanF1JointsIndextoeEnd } from "../../kinematics/f1-joints/humanF1JointsIndextoeEnd";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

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
  centres: [humanF1JointsIndextoe1, humanF1JointsIndextoe2, humanF1JointsIndextoeEnd],
  halves: [5],
  up: humanF1PlacementDirection("toe.index.up"),
  layout: humanConicSectionLimb(0),
  knots: [25, 33, 39, 47, 53],
  values: [
    // front (+u) extreme: u, mm
    [4.68, 5.02, 4.68, 3.93, 4.43],
    // front (+u) extreme: v, mm
    [-1.46, 0.11, -0.17, -0.04, -0.02],
    // side (+v) extreme: u, mm
    [-5.87, -4.22, -3.99, -3.17, -2.01],
    // side (+v) extreme: v, mm
    [7.36, 7.72, 8, 8.33, 7.71],
    // back (-u) extreme: u, mm
    [-14.64, -12.62, -11.45, -10.16, -7],
    // back (-u) extreme: v, mm
    [-2.93, -0.75, 0.51, 0.58, -0.1],
    // side (-v) extreme: u, mm
    [-2.17, -2.69, -3.35, -2.97, -2.07],
    // side (-v) extreme: v, mm
    [-7.93, -8.15, -8.35, -8.49, -7.05],
    // shoulder rho of the arc after anchor 0, share
    [0.4644, 0.4131, 0.4428, 0.4007, 0.3773],
    // shoulder rho of the arc after anchor 1, share
    [0.5503, 0.4981, 0.4803, 0.4884, 0.4403],
    // shoulder rho of the arc after anchor 2, share
    [0.5106, 0.4375, 0.4492, 0.5049, 0.5438],
    // shoulder rho of the arc after anchor 3, share
    [0.3877, 0.4248, 0.4355, 0.4082, 0.3382],
  ],

  // The part closes in a point at `tip`, the station where the reference's own loop vanishes; its cap starts at `from`.
  // Each extreme closes on its own outline's taper and bend (`own`, lofting.md: a closing law meets the wall's slope and bend where the two
  // meet): with one taper for the whole section the cap left the wall on top falling 0.13 mm a millimetre toward the tip where the wall
  // rises 0.08, and underneath 0.21 against the wall's 0.53 (secants over the last span), turns of 12 and 18 degrees.
  tips: [null, { from: 53, tip: 56.63, own: true }],
};
