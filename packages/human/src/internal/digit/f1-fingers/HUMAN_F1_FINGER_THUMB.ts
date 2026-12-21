import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsThumb1 } from "../../kinematics/f1-joints/humanF1JointsThumb1";
import { humanF1JointsThumb2 } from "../../kinematics/f1-joints/humanF1JointsThumb2";
import { humanF1JointsThumb3 } from "../../kinematics/f1-joints/humanF1JointsThumb3";
import { humanF1JointsThumbEnd } from "../../kinematics/f1-joints/humanF1JointsThumbEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { placeHumanDistalSections } from "../../limbs/distal-wall/placeHumanDistalSections";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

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
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    placeHumanDistalSections(path, { metacarpal: 0, proximal: 1, distal: 2 }, [
      {
        at: ["metacarpal", 4],
        depth: 2730,
        breadth: 2660,
        centre: [-85, 130],
        contour: {
          contacts: [-230, -215, -330, -115],
          shoulders: [0.44, 0.44, 0.44, 0.44],
        },
      },
      {
        at: ["metacarpal", 14],
        depth: 2840,
        breadth: 2920,
        centre: [-130, 210],
        contour: {
          contacts: [-310, -320, -510, -70],
          shoulders: [0.44, 0.44, 0.44, 0.44],
        },
      },
      {
        at: ["metacarpal", 26],
        depth: 2800,
        breadth: 2820,
        centre: [-200, 130],
        contour: {
          contacts: [-250, -300, -430, -100],
          shoulders: [0.44, 0.44, 0.44, 0.44],
        },
      },
      {
        at: ["metacarpal", 38],
        depth: 2660,
        breadth: 2610,
        centre: [-210, 65],
        contour: {
          contacts: [-205, -290, -415, -190],
          shoulders: [0.44, 0.44, 0.44, 0.44],
        },
      },
      {
        at: ["proximal", 7.63],
        depth: 1931,
        breadth: 1802,
        centre: [-189.5, 32],
        contour: {
          contacts: [-120, -7.5, -201, -151.5],
          shoulders: [0.4192, 0.3892, 0.3862, 0.4014],
        },
      },
      {
        at: ["proximal", 19.13],
        depth: 1765,
        breadth: 1764,
        centre: [-94.5, -14],
        contour: {
          contacts: [-29, 25.5, -208, -128.5],
          shoulders: [0.4131, 0.4841, 0.3453, 0.4262],
        },
      },
      {
        at: ["proximal", 24.13],
        depth: 1758,
        breadth: 1834,
        centre: [-125, -19],
        contour: {
          contacts: [30, -30, -47, -79],
          shoulders: [0.4185, 0.4096, 0.4468, 0.4372],
        },
      },
      {
        at: ["distal", 16.71],
        depth: 1255,
        breadth: 1636,
        centre: [-347.5, -41],
        contour: {
          contacts: [42, -7.5, 9, 129.5],
          shoulders: [0.3427, 0.395, 0.4817, 0.3428],
        },
      },
      {
        at: ["distal", 23.71],
        depth: 983,
        breadth: 1284,
        centre: [-194.5, -31],
        contour: {
          contacts: [48, -106.5, 83, 11.5],
          shoulders: [0.3321, 0.332, 0.4928, 0.3615],
        },
      },
    ]),
    95.63,
    100,
  ),
};
