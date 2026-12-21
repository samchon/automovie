import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsIndex1 } from "../../kinematics/f1-joints/humanF1JointsIndex1";
import { humanF1JointsIndex2 } from "../../kinematics/f1-joints/humanF1JointsIndex2";
import { humanF1JointsIndex3 } from "../../kinematics/f1-joints/humanF1JointsIndex3";
import { humanF1JointsIndexEnd } from "../../kinematics/f1-joints/humanF1JointsIndexEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { placeHumanDistalSections } from "../../limbs/distal-wall/placeHumanDistalSections";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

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
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    placeHumanDistalSections(path, { proximal: 0, middle: 1, distal: 2 }, [
      {
        at: ["proximal", 18],
        depth: 1827,
        breadth: 1796,
        centre: [6.5, 55],
        contour: {
          contacts: [59, 68.5, 66, -5.5],
          shoulders: [0.4517, 0.3937, 0.4302, 0.4091],
        },
      },
      {
        at: ["middle", 8.58],
        depth: 1625,
        breadth: 1472,
        centre: [20.5, 125],
        contour: {
          contacts: [91, 152.5, -3, -127.5],
          shoulders: [0.433, 0.4382, 0.4232, 0.4107],
        },
      },
      {
        at: ["middle", 15.08],
        depth: 1515,
        breadth: 1352,
        centre: [29.5, 114],
        contour: {
          contacts: [107, 139.5, 20, -99.5],
          shoulders: [0.4333, 0.4547, 0.3975, 0.4181],
        },
      },
      {
        at: ["distal", 6.19],
        depth: 1481,
        breadth: 1215,
        centre: [24.5, 142.5],
        contour: {
          contacts: [119.5, 33.5, -19.5, -152.5],
          shoulders: [0.4244, 0.3926, 0.3946, 0.4632],
        },
      },
      {
        at: ["distal", 19.19],
        depth: 1101,
        breadth: 805,
        centre: [-15.5, 140.5],
        contour: {
          contacts: [-22.5, 89.5, -44.5, 144.5],
          shoulders: [0.5364, 0.4919, 0.5378, 0.1675],
        },
      },
    ]),
    84.38,
    100,
  ),
};
