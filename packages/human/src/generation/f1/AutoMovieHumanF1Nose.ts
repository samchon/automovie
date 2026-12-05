import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { AutoMovieHumanConicRelief } from "../AutoMovieHumanConicRelief";
import { AutoMovieHumanConicSection } from "../AutoMovieHumanConicSection";
import { AutoMovieHumanF1Joints } from "../AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Placement } from "../AutoMovieHumanF1Placement";

/*
 * f1's nose tape wall.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes and one median point per quarter, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference head cut by this path's own planes over stations 5.5 to 24 mm, 38 sections 0.5 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the vertices of each section's hull lie
 * 0.22 mm from it on average and at most 1.33 mm; what lies inside that hull is not modelled. 105 independent numbers.
 */
export const AutoMovieHumanF1Nose: IAutoMovieHumanConicLoft.IFamily = {
  name: "nose",
  centres: [AutoMovieHumanF1Joints.noseRoot, AutoMovieHumanF1Joints.noseTip],
  halves: [],
  up: AutoMovieHumanF1Placement.direction("nose.up"),
  layout: AutoMovieHumanConicSection.limb(1),
  // Match the conic curvatures at the anterior median where the tip turns
  // into the wing. Ramp in over the distal wall and carry the match to the cap.
  curvatureMatch: { anchor: 1, stations: [17.525, 20.3, 24, 28] },
  knots: [5.5, 8.5, 11.5, 14.75, 24],
  values: [
    // front (+u) extreme: u, mm
    [26.27, 25.92, 26.85, 23.83, 9.57],
    // front (+u) extreme: v, mm
    [-1.41, 2.41, 3.39, 1.99, 0.25],
    // median fullness f of the arc pair around anchor 1, share
    [0.6383, 0.4059, 0.1653, 0.1288, 0.342],
    // side (+v) extreme: u, mm
    [-8.12, -8.41, -5.17, -3.99, 1.94],
    // side (+v) extreme: v, mm
    [17.88, 18.45, 18.08, 16.56, 9.31],
    // median fullness f of the arc pair around anchor 3, share
    [0.7308, 0.4129, 0.5711, 0.3359, 0.3905],
    // back (-u) extreme: u, mm
    [-13.16, -13.09, -13.33, -12.59, -7.97],
    // back (-u) extreme: v, mm
    [10.25, 7.59, -3.81, -3.64, -2.36],
    // median fullness f of the arc pair around anchor 5, share
    [0.822, 0.6926, 0.2751, 0.0716, 0.255],
    // side (-v) extreme: u, mm
    [-8.49, -7.69, -7.27, -5.6, 3.14],
    // side (-v) extreme: v, mm
    [-18.46, -18.49, -18.07, -16.66, -9.59],
    // median fullness f of the arc pair around anchor 7, share
    [0.5534, 0.491, 0.3921, 0.2719, 0.3509],
    // shoulder rho of the arc after anchor 0, share
    [0.9414, 0.8669, 0.9464, 0.5402, 0.6108],
    // shoulder rho of the arc after anchor 1, share
    [0.4873, 0.0519, 0.1686, 0.3086, 0.1699],
    // shoulder rho of the arc after anchor 2, share
    [0.0593, 0.3851, 0.3288, 0.5994, 0.5418],
    // shoulder rho of the arc after anchor 3, share
    [0.9404, 0.7787, 0.9431, 0.8339, 0.8671],
    // shoulder rho of the arc after anchor 4, share
    [0.6153, 0.7797, 0.9121, 0.4963, 0.5811],
    // shoulder rho of the arc after anchor 5, share
    [0.0595, 0.247, 0.2207, 0.4256, 0.6654],
    // shoulder rho of the arc after anchor 6, share
    [0.2416, 0.0806, 0.0762, 0.219, 0.3694],
    // shoulder rho of the arc after anchor 7, share
    [0.9426, 0.85, 0.9476, 0.796, 0.3088],
  ],

  // The part closes in a point at `tip`, a station placed by anatomy; its cap starts at `from`.
  tips: [null, { from: 24, tip: 28 }],

  // Reliefs: heights in mm of a uniform cubic B-spline net over a window of the wall's chart, moved along `axis`; they carry the skin that lies inside the tape wall.
  reliefs: [
    {
      // Carry the dorsum and crown of the tip from the vertical conic sections
      // produced by FamilyConicConvertNose onto the nose's forward-axis wall.
      // Fade the displacement before the basal folds and the vestibule.
      name: "nose.dorsum",
      stations: { start: 6, end: 27.78 },
      phases: { start: -2.97, end: 2.97 },
      axis: AutoMovieHumanF1Placement.direction("nose.dorsum.axis"),
      rows: 31,
      columns: 57,
      heights: AutoMovieHumanConicRelief.mirrored(31, 57, [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0.02, 0.12, 0.14, 0.09, 0.04, 0.03, 0.02, -0.17, -0.13, -0.01, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0.04, 0.05, 0.02, -0.04, -0.02, 0.01, -0.16, -0.12, -0.01, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, -0.01, -0.03, -0.13, -0.08, 0, -0.08, -0.07, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, -0.01, 0, 0.04, -0.14, -0.12, 0.03, 0.04, 0, 0.05, 0.01, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01,
        0, 0, 0, 0.05, 0.19, -0.07, -0.13, 0.07, 0.16, 0.07, 0.12, 0.01, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02,
        0, 0, 0, 0.06, 0.27, 0.04, -0.11, 0.08, 0.23, 0.14, 0.18, 0.03, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.01, 0,
        0, 0, -0.01, 0.05, 0.23, 0.14, -0.07, 0.06, 0.25, 0.18, 0.21, 0.07, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.04, -0.09,
        -0.02, -0.02, -0.04, 0.03, 0.15, 0.16, -0.04, 0.04, 0.22, 0.19, 0.19, 0.14, 0.02, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.01, -0.08, -0.22,
        -0.06, -0.03, -0.06, 0.02, 0.11, 0.17, -0.01, 0.02, 0.18, 0.17, 0.13, 0.17, 0.02, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.01, -0.13, -0.36,
        -0.08, -0.02, -0.06, 0.03, 0.12, 0.2, 0.06, 0.02, 0.16, 0.16, 0.07, 0.14, 0.03, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.02, -0.18, -0.5,
        -0.11, 0.01, -0.03, 0.04, 0.12, 0.2, 0.13, 0.05, 0.14, 0.13, 0.01, 0.09, 0.06, 0.01, 0.01,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.02, -0.22, -0.55,
        -0.12, 0.07, 0.02, 0.03, 0.06, 0.11, 0.11, 0.05, 0.09, 0.09, -0.03, 0.03, 0.1, 0.04, 0.04,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.03, -0.25, -0.48,
        -0.04, 0.16, 0.07, 0.02, 0.05, 0.08, 0.08, 0.04, 0.04, 0.03, -0.04, 0, 0.12, 0.05, 0.03,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.03, -0.28, -0.36,
        0.08, 0.28, 0.17, 0.03, 0.1, 0.13, 0.11, 0.04, 0.01, 0, -0.04, 0, 0.1, -0.01, -0.09,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.04, -0.3, -0.29,
        0.15, 0.36, 0.28, 0.05, 0.16, 0.21, 0.17, 0.07, 0.02, 0, -0.03, -0.01, 0.02, -0.15, -0.3,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.03, -0.24, -0.27,
        0.12, 0.34, 0.32, 0.1, 0.2, 0.26, 0.23, 0.13, 0.06, 0.03, 0, -0.02, -0.06, -0.29, -0.47,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, -0.08, -0.19,
        0.05, 0.22, 0.26, 0.13, 0.21, 0.27, 0.26, 0.18, 0.12, 0.09, 0.07, 0.03, -0.07, -0.3, -0.49,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0.09, 0,
        0.01, 0.08, 0.14, 0.1, 0.18, 0.24, 0.24, 0.2, 0.17, 0.16, 0.15, 0.11, -0.01, -0.24, -0.4,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.09, 0.22, 0.17,
        0.01, -0.06, -0.02, 0.02, 0.11, 0.17, 0.19, 0.19, 0.2, 0.24, 0.26, 0.23, 0.12, -0.09, -0.22,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.12, 0.29, 0.27,
        0.05, -0.16, -0.2, -0.11, 0, 0.06, 0.11, 0.15, 0.23, 0.32, 0.39, 0.39, 0.31, 0.15, 0.04,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.12, 0.28, 0.28,
        0.08, -0.2, -0.36, -0.28, -0.14, -0.08, -0.01, 0.09, 0.23, 0.4, 0.52, 0.57, 0.53, 0.42, 0.35,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.07, 0.19, 0.21,
        0.05, -0.2, -0.44, -0.44, -0.24, -0.19, -0.11, 0.03, 0.23, 0.45, 0.61, 0.7, 0.7, 0.65, 0.6,
        0, 0, 0, 0, 0, 0, 0, 0, 0, -0.01, -0.03, -0.01, 0.05, 0.06,
        -0.04, -0.21, -0.38, -0.35, -0.13, -0.04, 0.01, 0.11, 0.26, 0.43, 0.56, 0.63, 0.63, 0.59, 0.55,
        0, 0, 0, 0, 0, 0, 0, 0, -0.01, -0.04, -0.09, -0.11, -0.09, -0.08,
        -0.13, -0.23, -0.32, -0.27, -0.02, 0.13, 0.17, 0.2, 0.28, 0.39, 0.47, 0.5, 0.5, 0.45, 0.42,
        0, 0, 0, 0, 0, 0, 0, 0, -0.03, -0.08, -0.13, -0.15, -0.14, -0.13,
        -0.15, -0.19, -0.22, -0.17, 0.01, 0.19, 0.26, 0.26, 0.28, 0.32, 0.35, 0.35, 0.34, 0.3, 0.27,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ]),
    },
    {
      // Fitted at the reference's feature scale: the fit's fairing keeps a
      // seventeenth of the facet ripple and the alar rim's turn.
      name: "nose.floor",
      stations: { start: 8.5, end: 25 },
      phases: { start: 2.0416, end: 4.2416 },
      axis: AutoMovieHumanF1Placement.direction("nose.floor.axis"),
      rows: 15,
      columns: 17,
      heights: AutoMovieHumanConicRelief.mirrored(
        15,
        17,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 2.03, 2.11, 0.98, 0.01, -0.45, -0.55,
          0, 0, 0, 2.79, 2.99, 1.53, -0.06, -0.91, -1.06,
          0, 0, 0, 2.44, 2.76, 1.54, -0.1, -0.99, -0.98,
          0, 0, 0, 1.57, 2, 1.27, 0.14, -0.22, -0.11,
          0, 0, 0, 0.81, 1.2, 0.9, 0.42, 0.38, 0.33,
          0, 0, 0, 0.35, 0.6, 0.53, 0.34, 0.27, 0.11,
          0, 0, 0, 0.1, 0.25, 0.19, 0.06, 0.03, -0.08,
          0, 0, 0, -0.06, 0.07, -0.11, -0.18, -0.16, -0.27,
          0, 0, 0, -0.19, -0.11, -0.23, -0.18, -0.24, -0.41,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      name: "nose.under",
      stations: { start: 22.5, end: 27 },
      phases: { start: 2.0416, end: 4.2416 },
      axis: AutoMovieHumanF1Placement.direction("nose.under.axis"),
      rows: 16,
      columns: 21,
      heights: AutoMovieHumanConicRelief.mirrored(
        16,
        21,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0.02, 0.03, 0.04, 0.05, 0.04, 0.02, -0.02, -0.03,
          0, 0, 0, 0.05, 0.09, 0.11, 0.12, 0.1, 0.04, -0.04, -0.07,
          0, 0, 0, 0.08, 0.14, 0.18, 0.19, 0.16, 0.06, -0.05, -0.1,
          0, 0, 0, 0.1, 0.18, 0.22, 0.24, 0.21, 0.09, -0.06, -0.12,
          0, 0, 0, 0.11, 0.2, 0.25, 0.27, 0.23, 0.1, -0.06, -0.13,
          0, 0, 0, 0.1, 0.19, 0.24, 0.27, 0.23, 0.1, -0.05, -0.12,
          0, 0, 0, 0.08, 0.16, 0.21, 0.24, 0.21, 0.1, -0.04, -0.1,
          0, 0, 0, 0.06, 0.12, 0.16, 0.19, 0.17, 0.08, -0.02, -0.07,
          0, 0, 0, 0.03, 0.07, 0.1, 0.12, 0.11, 0.05, -0.01, -0.04,
          0, 0, 0, 0.01, 0.03, 0.04, 0.05, 0.04, 0.02, 0, -0.01,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      name: "nose.side",
      stations: { start: 3, end: 20 },
      phases: { start: -2, end: 2 },
      axis: AutoMovieHumanF1Placement.direction("nose.side.axis"),
      turn: AutoMovieHumanF1Placement.direction("nose.side.turn"),
      rows: 19,
      columns: 41,
      heights: AutoMovieHumanConicRelief.mirrored(
        19,
        41,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, -0.1, 0.13, 0.45, 0.71, 0.8, 0.6, 0.13, -0.2, -0.24, -0.17, -0.01, 0.05, 0.02, -0.07, -0.12, -0.11, -0.09, -0.09,
          0, 0, 0, -0.26, 0.14, 0.7, 1.2, 1.46, 1.28, 0.58, -0.04, -0.22, -0.17, 0.08, 0.09, -0.06, -0.23, -0.3, -0.27, -0.25, -0.25,
          0, 0, 0, -0.45, -0.1, 0.49, 1.07, 1.51, 1.63, 1.19, 0.53, 0.16, 0.08, 0.27, 0.11, -0.21, -0.41, -0.49, -0.46, -0.44, -0.44,
          0, 0, 0, -0.6, -0.39, 0.13, 0.71, 1.25, 1.62, 1.55, 1.06, 0.62, 0.42, 0.51, 0.25, -0.2, -0.48, -0.63, -0.63, -0.63, -0.63,
          0, 0, 0, -0.62, -0.56, -0.1, 0.44, 1.01, 1.5, 1.69, 1.43, 1.01, 0.76, 0.8, 0.61, 0.08, -0.35, -0.66, -0.76, -0.79, -0.8,
          0, 0, 0, -0.53, -0.57, -0.19, 0.29, 0.87, 1.41, 1.75, 1.67, 1.33, 1.06, 1.08, 1.02, 0.52, -0.06, -0.59, -0.83, -0.9, -0.91,
          0, 0, 0, -0.4, -0.54, -0.24, 0.19, 0.74, 1.3, 1.69, 1.72, 1.46, 1.2, 1.19, 1.23, 0.86, 0.27, -0.46, -0.83, -0.93, -0.92,
          0, 0, 0, -0.31, -0.56, -0.33, 0.07, 0.57, 1.11, 1.47, 1.54, 1.38, 1.14, 1.09, 1.15, 0.91, 0.45, -0.31, -0.77, -0.85, -0.83,
          0, 0, 0, -0.27, -0.66, -0.47, -0.08, 0.39, 0.85, 1.16, 1.24, 1.14, 0.96, 0.87, 0.89, 0.73, 0.4, -0.24, -0.65, -0.65, -0.61,
          0, 0, 0, -0.24, -0.77, -0.61, -0.2, 0.22, 0.59, 0.84, 0.92, 0.87, 0.73, 0.62, 0.61, 0.49, 0.22, -0.23, -0.46, -0.32, -0.28,
          0, 0, 0, -0.18, -0.78, -0.64, -0.25, 0.1, 0.37, 0.55, 0.61, 0.59, 0.49, 0.4, 0.36, 0.27, 0.07, -0.17, -0.16, 0.11, 0.11,
          0, 0, 0, -0.09, -0.57, -0.48, -0.19, 0.03, 0.18, 0.28, 0.32, 0.31, 0.26, 0.21, 0.17, 0.12, 0.01, -0.05, 0.1, 0.4, 0.4,
          0, 0, 0, -0.03, -0.24, -0.2, -0.07, 0.01, 0.06, 0.09, 0.1, 0.1, 0.08, 0.07, 0.05, 0.03, 0.01, 0.03, 0.14, 0.3, 0.31,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
  ],
};
