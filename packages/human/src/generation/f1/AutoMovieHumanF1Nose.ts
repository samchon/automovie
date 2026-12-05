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
      // Fair the turn from each alar rim into the floor across both stations
      // and phases, with the edges held at the surrounding wall.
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
          0, 0, 0.1461, 0.3466, 0.4322, 0.3086, 0.0922, -0.0741, -0.1319,
          0, 0, 0.5923, 1.3673, 1.6874, 1.1827, 0.2994, -0.3879, -0.6294,
          0, 0, 0.8607, 1.879, 2.2496, 1.4941, 0.2211, -0.7562, -1.0958,
          0, 0, 0.7922, 1.6379, 1.8983, 1.2102, 0.1229, -0.6567, -0.911,
          0, 0, 0.5234, 1.0613, 1.2435, 0.866, 0.2669, -0.1308, -0.2503,
          0, 0, 0.2538, 0.5383, 0.6973, 0.6184, 0.4112, 0.2562, 0.2043,
          0, 0, 0.114, 0.2708, 0.4038, 0.4223, 0.3292, 0.2172, 0.1683,
          0, 0, 0.0641, 0.1651, 0.2419, 0.2138, 0.1066, 0.0117, -0.0225,
          0, 0, 0.0124, 0.0424, 0.0489, -0.0171, -0.1098, -0.1729, -0.1951,
          0, 0, -0.0379, -0.0778, -0.1092, -0.1432, -0.1737, -0.2125, -0.2386,
          0, 0, -0.0174, -0.0375, -0.0492, -0.0521, -0.0529, -0.0645, -0.0748,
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
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.04, -0.01, 0, -0.03, 0.09,
          0.03, -0.1, -0.06, 0, 0, 0, 0.07, 0.09, 0.07, 0.16, 0.19, 0.09, -0.2,
          -0.14, 0, 0, 0, 0.22, 0.29, 0.33, 0.34, 0.31, 0.18, -0.12, -0.13, 0,
          0, 0, 0.3, 0.29, 0.4, 0.33, 0.4, 0.09, -0.05, -0.15, 0, 0, 0, 0.21,
          0.17, 0.26, 0.18, 0.36, 0.05, -0.17, -0.2, 0, 0, 0, 0.15, 0.21, 0.19,
          0.28, 0.26, 0.17, -0.13, -0.19, 0, 0, 0, 0.12, 0.24, 0.14, 0.32, 0.29,
          0.11, -0.05, -0.1, 0, 0, 0, 0.1, 0.17, 0.21, 0.31, 0.32, 0.2, -0.06,
          -0.1, 0, 0, 0, 0.08, 0.03, 0.18, 0.22, 0.22, 0.14, 0.02, -0.04, 0, 0,
          0, -0.03, 0.03, 0.08, 0.09, 0.17, 0.05, -0.01, -0.05, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0,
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
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.17,
          0.22, 0.72, 1.12, 1.14, 0.59, -0.34, -0.68, -0.51, -0.37, -0.11, 0.11,
          0.17, 0.07, -0.08, -0.18, -0.22, -0.23, 0, 0, 0, -0.32, 0.22, 0.81,
          1.39, 1.66, 1.46, 0.51, -0.18, -0.25, -0.24, 0.07, 0.12, -0.01, -0.1,
          -0.32, -0.48, -0.54, -0.56, 0, 0, 0, -0.45, -0.07, 0.43, 0.97, 1.41,
          1.66, 1.33, 0.64, 0.23, 0.07, 0.39, 0.16, -0.23, -0.38, -0.67, -0.82,
          -0.88, -0.9, 0, 0, 0, -0.66, -0.41, 0.08, 0.66, 1.17, 1.53, 1.51,
          1.07, 0.67, 0.37, 0.59, 0.35, -0.17, -0.45, -0.9, -1.07, -1.14, -1.17,
          0, 0, 0, -0.68, -0.56, -0.13, 0.43, 1, 1.46, 1.65, 1.42, 1.12, 0.77,
          0.76, 0.68, 0.06, -0.32, -0.83, -1.13, -1.28, -1.32, 0, 0, 0, -0.54,
          -0.57, -0.18, 0.3, 0.89, 1.41, 1.73, 1.66, 1.44, 1.15, 1, 0.99, 0.42,
          -0.16, -0.7, -1.07, -1.27, -1.33, 0, 0, 0, -0.37, -0.54, -0.21, 0.19,
          0.76, 1.31, 1.67, 1.66, 1.51, 1.26, 1.08, 1.1, 0.74, 0.11, -0.57,
          -0.95, -1.13, -1.18, 0, 0, 0, -0.29, -0.56, -0.32, 0.07, 0.57, 1.12,
          1.46, 1.47, 1.35, 1.17, 1, 1, 0.7, 0.31, -0.42, -0.76, -0.89, -0.94,
          0, 0, 0, -0.25, -0.61, -0.42, -0.08, 0.39, 0.85, 1.14, 1.18, 1.08,
          0.96, 0.8, 0.72, 0.54, 0.27, -0.37, -0.58, -0.62, -0.69, 0, 0, 0,
          -0.18, -0.66, -0.48, -0.21, 0.23, 0.59, 0.81, 0.86, 0.81, 0.7, 0.58,
          0.49, 0.37, 0.12, -0.39, -0.57, -0.41, -0.51, 0, 0, 0, -0.02, -0.62,
          -0.5, -0.29, 0.1, 0.38, 0.55, 0.59, 0.57, 0.47, 0.38, 0.31, 0.23,
          0.03, -0.31, -0.4, -0.01, -0.17, 0, 0, 0, 0.12, -0.4, -0.4, -0.26,
          -0.02, 0.17, 0.29, 0.3, 0.28, 0.23, 0.2, 0.12, 0.1, 0.01, -0.15,
          -0.23, 0.35, 0.49, 0, 0, 0, 0.11, -0.05, -0.13, -0.12, -0.06, 0.02,
          0.05, 0.06, 0.04, 0.03, 0.06, 0.03, 0.02, -0.01, 0.04, 0.06, 0.37,
          0.58, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
  ],
};
