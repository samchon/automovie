import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanF1JointsThumb1 } from "../../kinematics/f1-joints/humanF1JointsThumb1";
import { humanF1JointsThumb2 } from "../../kinematics/f1-joints/humanF1JointsThumb2";
import { humanF1JointsThumb3 } from "../../kinematics/f1-joints/humanF1JointsThumb3";
import { humanF1JointsThumbEnd } from "../../kinematics/f1-joints/humanF1JointsThumbEnd";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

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
  centres: [humanF1JointsThumb1, humanF1JointsThumb2, humanF1JointsThumb3, humanF1JointsThumbEnd],
  halves: [5,5],
  up: humanF1PlacementDirection("finger.thumb.up"),
  layout: humanConicSectionLimb(0),
  // The thumb's ray: from the carpometacarpal joint, through the thenar, to the tip. ESTIMATE: the four sections to 38 mm follow the hand's
  // own skin along this path, proud of it on the radial and palmar sides, where the hand's wall ends in a corner at the metacarpophalangeal
  // joint, and inside it toward the palm and the first web; `HUMAN_F1_DIGIT_ROOTS` registers them on the person's hand. The section
  // fitted at 43 mm crossed the web and is left out.
  knots: [4, 14, 26, 38, 51, 62.5, 67.5, 85, 92],
  values: [
    // front (+u) extreme: u, mm
    [12.8, 12.9, 12, 11.2, 7.76, 7.88, 7.54, 2.8, 2.97],
    // front (+u) extreme: v, mm
    [-1, -1, -1.2, -1.4, -0.88, -0.43, 0.11, 0.01, 0.17],
    // side (+v) extreme: u, mm
    [-3, -4.5, -5, -5, -1.97, -0.69, -1.55, -3.55, -3.01],
    // side (+v) extreme: v, mm
    [14.6, 16.7, 15.4, 13.7, 9.33, 8.68, 8.98, 7.77, 6.11],
    // back (-u) extreme: u, mm
    [-14.5, -15.5, -16, -15.4, -11.55, -9.77, -10.04, -9.75, -6.86],
    // back (-u) extreme: v, mm
    [-2, -3, -3, -3.5, -1.69, -2.22, -0.66, -0.32, 0.52],
    // side (-v) extreme: u, mm
    [-2, -2, -3, -4, -3.41, -2.23, -2.04, -2.18, -1.83],
    // side (-v) extreme: v, mm
    [-12, -12.5, -12.8, -12.4, -8.69, -8.96, -9.36, -8.59, -6.73],
    // shoulder rho of the arc after anchor 0, share
    [0.44, 0.44, 0.44, 0.44, 0.4192, 0.4131, 0.4185, 0.3427, 0.3321],
    // shoulder rho of the arc after anchor 1, share
    [0.44, 0.44, 0.44, 0.44, 0.3892, 0.4841, 0.4096, 0.395, 0.332],
    // shoulder rho of the arc after anchor 2, share
    [0.44, 0.44, 0.44, 0.44, 0.3862, 0.3453, 0.4468, 0.4817, 0.4928],
    // shoulder rho of the arc after anchor 3, share
    [0.44, 0.44, 0.44, 0.44, 0.4014, 0.4262, 0.4372, 0.3428, 0.3615],
  ],

  // The part closes in a point at `tip`, the station where the reference's own loop vanishes; its cap starts at `from`.
  // Each extreme closes on its own outline's taper and bend (`own`, lofting.md: a closing law meets the wall's slope and bend where the two
  // meet): with one taper for the whole section the cap left the wall on the nail's side falling 0.12 mm a millimetre toward the tip where
  // the wall rises 0.02, and on the pad 0.27 against the wall's 0.41 (secants over the last span), a turn of 8 degrees on each. The tip's
  // flat end in `hand.front` is not this: it stayed with `own`, where the path runs 2.97 mm under the nail's side and 6.86 mm over the pad.
  tips: [null, { from: 92, tip: 95.63, own: true }],
};
