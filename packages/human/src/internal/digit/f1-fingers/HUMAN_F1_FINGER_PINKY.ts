import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsPinky1 } from "../../kinematics/f1-joints/humanF1JointsPinky1";
import { humanF1JointsPinky2 } from "../../kinematics/f1-joints/humanF1JointsPinky2";
import { humanF1JointsPinky3 } from "../../kinematics/f1-joints/humanF1JointsPinky3";
import { humanF1JointsPinkyEnd } from "../../kinematics/f1-joints/humanF1JointsPinkyEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { placeHumanDistalSections } from "../../limbs/distal-wall/placeHumanDistalSections";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsPinky1, humanF1JointsPinky2, humanF1JointsPinky3, humanF1JointsPinkyEnd],
  halves: [5,5],
};

/**
 * f1's finger.pinky tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 16 to 61 mm, 46 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.13 mm from it on average and at most 0.45 mm. 126 independent numbers.
 */
export const HUMAN_F1_FINGER_PINKY: IAutoMovieHumanConicLoft.IFamily = {
  name: "finger.pinky",
  ...path,
  up: humanF1PlacementDirection("finger.pinky.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    placeHumanDistalSections(path, { proximal: 0, middle: 1, distal: 2 }, [
      {
        at: ["proximal", 16],
        depth: 1527,
        breadth: 1489,
        centre: [-0.5, -63.5],
        contour: {
          contacts: [78.5, -66.5, 12.5, -47.5],
          medians: [0.4557, 0.4818, 0.4763, 0.4592],
          shoulders: [0.4929, 0.5031, 0.4982, 0.4993, 0.5023, 0.4991, 0.5019, 0.4954],
        },
      },
      {
        at: ["proximal", 22],
        depth: 1468,
        breadth: 1445,
        centre: [-34, 13.5],
        contour: {
          contacts: [80.5, -69, 60.5, 38],
          medians: [0.4735, 0.4845, 0.4789, 0.4682],
          shoulders: [0.4976, 0.5024, 0.5, 0.4992, 0.4994, 0.4972, 0.5016, 0.4991],
        },
      },
      {
        at: ["middle", 11.97],
        depth: 1294,
        breadth: 1185,
        centre: [-47, 25.5],
        contour: {
          contacts: [-8.5, -72, 82.5, 53],
          medians: [0.4768, 0.4791, 0.4715, 0.481],
          shoulders: [0.4992, 0.497, 0.4992, 0.4989, 0.5006, 0.4989, 0.4977, 0.4989],
        },
      },
      {
        at: ["distal", 2.78],
        depth: 1250,
        breadth: 1083,
        centre: [-27, 22.5],
        contour: {
          contacts: [0.5, -77, 68.5, 59],
          medians: [0.4749, 0.4717, 0.481, 0.4826],
          shoulders: [0.5017, 0.4998, 0.5024, 0.5018, 0.498, 0.4986, 0.5, 0.4993],
        },
      },
      {
        at: ["distal", 10.78],
        depth: 1144,
        breadth: 961,
        centre: [16, 102.5],
        contour: {
          contacts: [-34.5, -33, 125.5, 65],
          medians: [0.4905, 0.493, 0.4639, 0.4812],
          shoulders: [0.4976, 0.4985, 0.4988, 0.4983, 0.5062, 0.5014, 0.4971, 0.4999],
        },
      },
      {
        at: ["distal", 17.78],
        depth: 923,
        breadth: 698,
        centre: [38.5, 85],
        contour: {
          contacts: [2, -35.5, 150, -24.5],
          medians: [0.4821, 0.4835, 0.4475, 0.4769],
          shoulders: [0.5002, 0.5021, 0.5014, 0.4998, 0.506, 0.5084, 0.5008, 0.5024],
        },
      },
    ]),
    64.63,
    100,
  ),
};
