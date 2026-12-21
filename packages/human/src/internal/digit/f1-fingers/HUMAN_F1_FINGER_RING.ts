import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1JointsRing1 } from "../../kinematics/f1-joints/humanF1JointsRing1";
import { humanF1JointsRing2 } from "../../kinematics/f1-joints/humanF1JointsRing2";
import { humanF1JointsRing3 } from "../../kinematics/f1-joints/humanF1JointsRing3";
import { humanF1JointsRingEnd } from "../../kinematics/f1-joints/humanF1JointsRingEnd";
import { buildHumanDigitWall } from "../../limbs/distal-wall/buildHumanDigitWall";
import { placeHumanDistalSections } from "../../limbs/distal-wall/placeHumanDistalSections";
import { humanF1PlacementDirection } from "../../native-body/f1-placement/humanF1PlacementDirection";

const path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves"> = {
  centres: [humanF1JointsRing1, humanF1JointsRing2, humanF1JointsRing3, humanF1JointsRingEnd],
  halves: [5,5],
};

/**
 * f1's finger.ring tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference body cut by this path's own planes over stations 24 to 83 mm, 60 sections 1 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie
 * 0.15 mm from it on average and at most 0.72 mm. 147 independent numbers.
 */
export const HUMAN_F1_FINGER_RING: IAutoMovieHumanConicLoft.IFamily = {
  name: "finger.ring",
  ...path,
  up: humanF1PlacementDirection("finger.ring.up"),
  // Transverse calipers in 0.01 mm divisions, the fitted tape's resolution.
  // The centre and tangential offsets can fall on half divisions.
  ...buildHumanDigitWall(
    placeHumanDistalSections(path, { proximal: 0, middle: 1, distal: 2 }, [
      {
        at: ["proximal", 24],
        depth: 1598,
        breadth: 1683,
        centre: [51, 50.5],
        contour: {
          contacts: [75.5, -106, 68.5, -28],
          medians: [0.4841, 0.4923, 0.4939, 0.4887],
          shoulders: [0.5011, 0.498, 0.4987, 0.5008, 0.5002, 0.4989, 0.5002, 0.4996],
        },
      },
      {
        at: ["middle", 0.95],
        depth: 1637,
        breadth: 1642,
        centre: [-25.5, 71],
        contour: {
          contacts: [-15, -53.5, -40, 100.5],
          medians: [0.4939, 0.4962, 0.4961, 0.4964],
          shoulders: [0.5003, 0.4999, 0.4994, 0.4998, 0.5, 0.5001, 0.5002, 0.4993],
        },
      },
      {
        at: ["middle", 6.95],
        depth: 1573,
        breadth: 1445,
        centre: [-35.5, -9.5],
        contour: {
          contacts: [5.5, -96.5, 74.5, 48.5],
          medians: [0.4937, 0.4966, 0.4915, 0.491],
          shoulders: [0.4996, 0.4997, 0.5, 0.4999, 0.5008, 0.4997, 0.5005, 0.5011],
        },
      },
      {
        at: ["middle", 16.45],
        depth: 1457,
        breadth: 1360,
        centre: [-54.5, 6],
        contour: {
          contacts: [47, -80.5, 65, -23.5],
          medians: [0.4921, 0.4954, 0.4938, 0.4931],
          shoulders: [0.4999, 0.5006, 0.4997, 0.4996, 0.4998, 0.4998, 0.5001, 0.4995],
        },
      },
      {
        at: ["middle", 26.95],
        depth: 1392,
        breadth: 1177,
        centre: [-56, -14.5],
        contour: {
          contacts: [35.5, -7, 9.5, 46],
          medians: [0.4966, 0.4969, 0.4944, 0.4932],
          shoulders: [0.4994, 0.4999, 0.5, 0.5, 0.5002, 0.4993, 0.5003, 0.5006],
        },
      },
      {
        at: ["distal", 7.55],
        depth: 1276,
        breadth: 1050,
        centre: [-47, 87],
        contour: {
          contacts: [-6, -27, 43, 64],
          medians: [0.4923, 0.4938, 0.49, 0.494],
          shoulders: [0.5002, 0.5004, 0.4996, 0.4997, 0.5011, 0.5005, 0.4996, 0.4998],
        },
      },
      {
        at: ["distal", 16.55],
        depth: 1065,
        breadth: 809,
        centre: [-44.5, 58.5],
        contour: {
          contacts: [47.5, 57.5, 11.5, 84.5],
          medians: [0.5005, 0.4966, 0.4932, 0.4962],
          shoulders: [0.4997, 0.4999, 0.5012, 0.4998, 0.4993, 0.4986, 0.4994, 0.5003],
        },
      },
    ]),
    86.13,
    100,
  ),
};
