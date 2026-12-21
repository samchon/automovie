import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsMiddle1 } from "../../kinematics/f1-joints/humanF1JointsMiddle1";
import { humanF1JointsMiddle2 } from "../../kinematics/f1-joints/humanF1JointsMiddle2";
import { humanF1JointsMiddle3 } from "../../kinematics/f1-joints/humanF1JointsMiddle3";
import { humanF1JointsMiddleEnd } from "../../kinematics/f1-joints/humanF1JointsMiddleEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { placeHumanDistalSections } from "../../limbs/distal-wall/placeHumanDistalSections";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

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
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    placeHumanDistalSections(path, { proximal: 0, middle: 1, distal: 2 }, [
      {
        at: ["proximal", 21],
        depth: 1756,
        breadth: 1762,
        centre: [-36, 107],
        contour: {
          contacts: [170, 399, 43, 37],
          shoulders: [0.4011, 0.5972, 0.3743, 0.453],
        },
      },
      {
        at: ["proximal", 33],
        depth: 1781,
        breadth: 1800,
        centre: [-11.5, 61],
        contour: {
          contacts: [-87, -25.5, 82, 8.5],
          shoulders: [0.4937, 0.3991, 0.4548, 0.4257],
        },
      },
      {
        at: ["proximal", 41],
        depth: 1815,
        breadth: 1739,
        centre: [0.5, 10.5],
        contour: {
          contacts: [-9.5, 135.5, -77.5, -186.5],
          shoulders: [0.4067, 0.4683, 0.3586, 0.507],
        },
      },
      {
        at: ["middle", 5.02],
        depth: 1724,
        breadth: 1536,
        centre: [14, -30],
        contour: {
          contacts: [12, 115, -10, -55],
          shoulders: [0.4344, 0.4561, 0.4198, 0.4429],
        },
      },
      {
        at: ["middle", 17.02],
        depth: 1584,
        breadth: 1435,
        centre: [21, -9.5],
        contour: {
          contacts: [32.5, 40, 30.5, -14],
          shoulders: [0.4502, 0.4413, 0.4311, 0.4281],
        },
      },
      {
        at: ["middle", 25.02],
        depth: 1520,
        breadth: 1312,
        centre: [25, -5],
        contour: {
          contacts: [19, 18, 40, -33],
          shoulders: [0.4534, 0.4228, 0.4611, 0.4854],
        },
      },
      {
        at: ["distal", 10.06],
        depth: 1451,
        breadth: 1160,
        centre: [6.5, 126],
        contour: {
          contacts: [10, -7.5, -39, -27.5],
          shoulders: [0.3903, 0.4044, 0.3764, 0.4198],
        },
      },
      {
        at: ["distal", 18.06],
        depth: 1172,
        breadth: 866,
        centre: [-30, 105],
        contour: {
          contacts: [23, 75, 10, 111],
          shoulders: [0.4633, 0.4044, 0.3866, 0.2515],
        },
      },
    ]),
    92.88,
    100,
  ),
};
