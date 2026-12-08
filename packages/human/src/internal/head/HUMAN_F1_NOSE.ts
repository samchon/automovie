import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanConicReliefMirrored } from "../conic/conic-relief/humanConicReliefMirrored";
import { humanConicSectionBilateral } from "../conic/conic-section/humanConicSectionBilateral";
import { humanF1JointsNoseRoot } from "../kinematics/f1-joints/humanF1JointsNoseRoot";
import { humanF1JointsNoseTip } from "../kinematics/f1-joints/humanF1JointsNoseTip";
import { humanF1PlacementDirection } from "../native-body/f1-placement/humanF1PlacementDirection";

/*
 * f1's nose tape wall.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape). Its front and back extremes stand on the median line and its +v half is reflected in it.
 *
 * Source: the f1 reference head cut by this path's own planes over stations 5.5 to 27.5 mm, 45 sections 0.5 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections with bounded conic shoulders). Regenerated through the engine's view loft from these numbers alone, the vertices
 * of each section's hull lie 0.27 mm from it on average; what lies inside that hull is carried by the cast relief nets. 66 independent numbers.
 */
export const HUMAN_F1_NOSE: IAutoMovieHumanConicLoft.IFamily = {
  name: "nose",
  centres: [humanF1JointsNoseRoot, humanF1JointsNoseTip],
  halves: [],
  get up() {
    return humanF1PlacementDirection("nose.up");
  },
  layout: humanConicSectionBilateral(1),
  knots: [5.5, 8.5, 13.5, 16.5, 24.5, 27.5],
  values: [
    // front (+u) extreme: u, mm
    [26.27, 26.12, 26.21, 21.19, 9.65, 5.73],
    // median fullness f of the arc pair around anchor 1, share
    [0.5906, 0.4558, 0.2097, 0.1743, 0.4022, 0.3524],
    // side (+v) extreme: u, mm
    [-8.19, -9.12, -5.49, -2.34, 0.81, 0.74],
    // side (+v) extreme: v, mm
    [18.37, 18.04, 17.21, 15.25, 8.34, 5.15],
    // median fullness f of the arc pair around anchor 3, share
    [0.7198, 0.5024, 0.3119, 0.2734, 0.3301, 0.3617],
    // back (-u) extreme: u, mm
    [-13.33, -13.28, -12.88, -11.26, -7.61, -3.8],
    // shoulder rho of the arc after anchor 0, share
    [0.7084, 0.7179, 0.7035, 0.7056, 0.4523, 0.6425],
    // shoulder rho of the arc after anchor 1, share
    [0.4072, 0.2584, 0.3119, 0.2908, 0.4845, 0.6178],
    // shoulder rho of the arc after anchor 2, share
    [0.3834, 0.3511, 0.3814, 0.7002, 0.4438, 0.5807],
    // shoulder rho of the arc after anchor 3, share
    [0.5179, 0.4824, 0.6956, 0.5071, 0.5352, 0.4764],
  ],

  // The part closes in a point at `tip`, the station where the reference's own loop vanishes; its cap starts at `from` inside the domain so the wall keeps its dome curvature.
  tips: [null, { from: 26, tip: 28.63, centre: [0.74, 0], own: true }],

  // Reliefs: heights in mm of a uniform cubic B-spline net over a window of the wall's chart, moved along `axis`; they carry the skin that lies inside the tape wall.
  reliefs: [
    {
      name: "nose.floor",
      stations: { start: 8.5, end: 25 },
      phases: { start: 2.0416, end: 4.2416 },
      get axis() {
        return humanF1PlacementDirection("nose.floor.axis");
      },
      rows: 15,
      columns: 17,
      heights: humanConicReliefMirrored(
        15,
        17,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 1.69, 2.09, 1.12, -0.21, -0.59, -0.59,
          0, 0, 0, 2.73, 3.3, 1.45, -0.8, -1.22, -1.1,
          0, 0, 0, 2.94, 3.24, 0.91, -1.33, -1.35, -1.07,
          0, 0, 0, 2.48, 2.8, 1.06, -0.61, -0.68, -0.52,
          0, 0, 0, 1.85, 2.56, 1.72, 0.24, -0.35, -0.34,
          0, 0, 0, 1.47, 2.5, 2.08, 0.3, -0.47, -0.38,
          0, 0, 0, 1.24, 2.27, 1.99, 0.13, -0.41, -0.23,
          0, 0, 0, 0.84, 1.26, 0.93, -0.14, -0.2, -0.05,
          0, 0, 0, 0.39, 0.27, 0.04, -0.13, -0.01, 0.04,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      name: "nose.under",
      stations: { start: 22.5, end: 27.5 },
      phases: { start: 2.0416, end: 4.2416 },
      get axis() {
        return humanF1PlacementDirection("nose.under.axis");
      },
      rows: 16,
      columns: 21,
      heights: humanConicReliefMirrored(
        16,
        21,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0.02, 0.03, 0.02, 0.01, 0, 0, -0.01, -0.01,
          0, 0, 0, 0.05, 0.06, 0.04, 0.02, 0, -0.01, -0.03, -0.03,
          0, 0, 0, 0.07, 0.08, 0.05, 0.02, 0, -0.03, -0.05, -0.06,
          0, 0, 0, 0.07, 0.08, 0.05, 0.01, -0.02, -0.05, -0.08, -0.09,
          0, 0, 0, 0.06, 0.07, 0.04, 0, -0.04, -0.07, -0.11, -0.12,
          0, 0, 0, 0.05, 0.05, 0.02, -0.02, -0.05, -0.09, -0.13, -0.14,
          0, 0, 0, 0.03, 0.03, 0, -0.03, -0.06, -0.1, -0.13, -0.15,
          0, 0, 0, 0.02, 0.02, -0.01, -0.03, -0.06, -0.09, -0.12, -0.13,
          0, 0, 0, 0.01, 0.01, -0.01, -0.03, -0.04, -0.07, -0.08, -0.09,
          0, 0, 0, 0, 0, 0, -0.01, -0.02, -0.03, -0.04, -0.04,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      name: "nose.side",
      stations: { start: 3, end: 27.5 },
      phases: { start: -2.3916, end: 2.3916 },
      get axis() {
        return humanF1PlacementDirection("nose.side.axis");
      },
      get turn() {
        return humanF1PlacementDirection("nose.side.turn");
      },
      rows: 29,
      columns: 49,
      heights: humanConicReliefMirrored(
        29,
        49,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0.04, 0.11, 0.03, -0.05, 0.04, 0.23, 0.46, 0.65, 0.7, 0.53, 0.21, -0.02, -0.06, -0.02, 0.04, 0.05, -0.01, -0.36, -0.76, -0.67, -0.51, -0.45,
          0, 0, 0, 0.05, 0.23, 0.01, -0.19, -0.02, 0.39, 0.88, 1.3, 1.46, 1.2, 0.58, 0.1, -0.04, 0.01, 0.1, 0.07, -0.06, -0.75, -1.7, -1.6, -1.29, -1.17,
          0, 0, 0, 0.01, 0.25, -0.11, -0.44, -0.25, 0.24, 0.85, 1.42, 1.75, 1.65, 1.06, 0.45, 0.17, 0.13, 0.18, 0.03, -0.17, -0.93, -2.25, -2.4, -2.12, -1.99,
          0, 0, 0, -0.03, 0.22, -0.23, -0.69, -0.56, -0.11, 0.5, 1.12, 1.6, 1.77, 1.44, 0.9, 0.5, 0.33, 0.28, -0.01, -0.3, -0.92, -2.32, -2.9, -2.81, -2.72,
          0, 0, 0, -0.04, 0.22, -0.25, -0.85, -0.81, -0.43, 0.14, 0.76, 1.33, 1.7, 1.66, 1.28, 0.86, 0.58, 0.43, 0.06, -0.34, -0.83, -2.08, -3.04, -3.24, -3.23,
          0, 0, 0, -0.03, 0.21, -0.16, -0.85, -0.93, -0.6, -0.09, 0.51, 1.12, 1.6, 1.76, 1.54, 1.19, 0.86, 0.64, 0.26, -0.22, -0.7, -1.72, -2.85, -3.33, -3.43,
          0, 0, 0, -0.02, 0.15, -0.02, -0.69, -0.9, -0.65, -0.19, 0.37, 0.98, 1.52, 1.79, 1.7, 1.42, 1.1, 0.85, 0.51, 0.02, -0.5, -1.32, -2.38, -3.04, -3.26,
          0, 0, 0, 0.02, 0.06, 0.08, -0.43, -0.76, -0.62, -0.22, 0.3, 0.89, 1.44, 1.74, 1.72, 1.5, 1.21, 0.97, 0.69, 0.29, -0.25, -0.96, -1.74, -2.41, -2.74,
          0, 0, 0, 0.12, 0.02, 0.06, -0.17, -0.56, -0.56, -0.23, 0.24, 0.79, 1.31, 1.6, 1.59, 1.43, 1.18, 0.95, 0.74, 0.45, -0.02, -0.67, -1.15, -1.57, -1.88,
          0, 0, 0, 0.22, 0.06, -0.07, -0.04, -0.37, -0.5, -0.26, 0.16, 0.66, 1.11, 1.35, 1.35, 1.22, 1.01, 0.81, 0.65, 0.46, 0.08, -0.51, -0.76, -0.79, -0.94,
          0, 0, 0, 0.3, 0.14, -0.21, -0.09, -0.25, -0.44, -0.31, 0.05, 0.48, 0.84, 1.03, 1.03, 0.92, 0.75, 0.57, 0.45, 0.32, 0.01, -0.47, -0.56, -0.29, -0.26,
          0, 0, 0, 0.39, 0.28, -0.28, -0.25, -0.22, -0.39, -0.35, -0.07, 0.28, 0.56, 0.69, 0.69, 0.59, 0.45, 0.31, 0.2, 0.1, -0.15, -0.5, -0.46, -0.03, 0.09,
          0, 0, 0, 0.55, 0.55, -0.25, -0.43, -0.26, -0.32, -0.32, -0.14, 0.12, 0.32, 0.41, 0.4, 0.32, 0.21, 0.1, 0, -0.09, -0.26, -0.47, -0.34, 0.1, 0.22,
          0, 0, 0, 0.77, 0.9, -0.12, -0.55, -0.33, -0.26, -0.23, -0.14, 0.04, 0.18, 0.24, 0.21, 0.14, 0.07, 0, -0.08, -0.15, -0.25, -0.31, -0.15, 0.18, 0.25,
          0, 0, 0, 0.93, 1.12, 0.04, -0.54, -0.37, -0.23, -0.13, -0.09, 0.02, 0.12, 0.15, 0.13, 0.08, 0.04, 0.02, -0.04, -0.1, -0.13, -0.07, 0.09, 0.26, 0.28,
          0, 0, 0, 0.88, 0.98, 0.11, -0.42, -0.37, -0.23, -0.07, -0.03, 0.04, 0.12, 0.14, 0.12, 0.1, 0.08, 0.1, 0.07, 0.03, 0.04, 0.13, 0.25, 0.31, 0.3,
          0, 0, 0, 0.59, 0.64, 0.14, -0.28, -0.35, -0.25, -0.07, 0, 0.06, 0.13, 0.15, 0.13, 0.14, 0.15, 0.19, 0.18, 0.16, 0.18, 0.25, 0.29, 0.29, 0.29,
          0, 0, 0, 0.3, 0.38, 0.16, -0.14, -0.29, -0.26, -0.11, 0, 0.06, 0.12, 0.14, 0.14, 0.17, 0.21, 0.25, 0.25, 0.24, 0.25, 0.26, 0.25, 0.23, 0.23,
          0, 0, 0, 0.15, 0.25, 0.18, -0.03, -0.21, -0.24, -0.14, -0.04, 0.01, 0.05, 0.09, 0.11, 0.16, 0.22, 0.27, 0.27, 0.25, 0.22, 0.2, 0.16, 0.14, 0.14,
          0, 0, 0, 0.11, 0.2, 0.17, 0.02, -0.14, -0.21, -0.17, -0.11, -0.09, -0.05, 0, 0.04, 0.1, 0.17, 0.23, 0.23, 0.18, 0.13, 0.09, 0.05, 0.03, 0.03,
          0, 0, 0, 0.09, 0.15, 0.12, 0.01, -0.11, -0.19, -0.19, -0.19, -0.2, -0.17, -0.12, -0.07, -0.01, 0.05, 0.1, 0.12, 0.07, 0.01, -0.03, -0.06, -0.08, -0.08,
          0, 0, 0, 0.06, 0.1, 0.06, -0.01, -0.1, -0.17, -0.2, -0.23, -0.26, -0.25, -0.2, -0.17, -0.13, -0.1, -0.06, -0.03, -0.05, -0.08, -0.11, -0.12, -0.13, -0.13,
          0, 0, 0, 0.03, 0.04, 0.02, -0.01, -0.05, -0.09, -0.12, -0.16, -0.19, -0.18, -0.16, -0.15, -0.14, -0.14, -0.12, -0.09, -0.08, -0.08, -0.08, -0.08, -0.08, -0.09,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
  ],
};
