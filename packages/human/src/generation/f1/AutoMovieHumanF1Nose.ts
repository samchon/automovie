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
 * (the path of a taut tape). Its front and back extremes stand on the median line and its +v half is reflected in it.
 *
 * Source: the f1 reference head cut by this path's own planes over stations 5.5 to 27.5 mm, 45 sections 0.5 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the vertices of each section's hull lie
 * 0.22 mm from it on average and at most 1.19 mm; what lies inside that hull is not modelled. 77 independent numbers.
 */
export const AutoMovieHumanF1Nose: IAutoMovieHumanConicLoft.IFamily = {
  name: "nose",
  centres: [AutoMovieHumanF1Joints.noseRoot, AutoMovieHumanF1Joints.noseTip],
  halves: [],
  up: AutoMovieHumanF1Placement.direction("nose.up"),
  layout: AutoMovieHumanConicSection.bilateral(1),
  knots: [5.5, 8.5, 11.5, 16.5, 19.5, 24.5, 27.5],
  values: [
    // front (+u) extreme: u, mm
    [26.11, 26.04, 26.5, 22.06, 16.09, 9.78, 5.55],
    // median fullness f of the arc pair around anchor 1, share
    [0.593, 0.4398, 0.3154, 0.1762, 0.3003, 0.3544, 0.3348],
    // side (+v) extreme: u, mm
    [-8.03, -7.36, -8.31, -4.29, -2.6, 1.22, 2.13],
    // side (+v) extreme: v, mm
    [18.28, 18.45, 17.63, 15.35, 12.88, 8.64, 4.66],
    // median fullness f of the arc pair around anchor 3, share
    [0.824, 0.6496, 0.4079, 0.1055, 0.1565, 0.2676, 0.5495],
    // back (-u) extreme: u, mm
    [-13.03, -13.06, -13.05, -11.96, -9.95, -8.08, -3.3],
    // shoulder rho of the arc after anchor 0, share
    [0.85, 0.85, 0.85, 0.6088, 0.4427, 0.53, 0.2202],
    // shoulder rho of the arc after anchor 1, share
    [0.3915, 0.0546, 0.3791, 0.85, 0.5517, 0.4811, 0.3766],
    // shoulder rho of the arc after anchor 2, share
    [0.042, 0.3543, 0.059, 0.5401, 0.6534, 0.536, 0.85],
    // shoulder rho of the arc after anchor 3, share
    [0.6796, 0.5228, 0.85, 0.5338, 0.7663, 0.4368, 0.5398],
  ],

  // The part closes in a point at `tip`, the station where the reference's own loop vanishes; its cap starts at `from` inside the domain so the wall keeps its dome curvature.
  tips: [null, { from: 26, tip: 28.63, centre: [0.74, 0], own: true }],

  // Reliefs: heights in mm of a uniform cubic B-spline net over a window of the wall's chart, moved along `axis`; they carry the skin that lies inside the tape wall.
  reliefs: [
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
          0, 0, 0, 1.97, 2.18, 1.05, 0.04, -0.42, -0.53,
          0, 0, 0, 2.8, 3.12, 1.61, -0.03, -0.87, -0.98,
          0, 0, 0, 2.56, 2.88, 1.57, -0.14, -0.94, -0.81,
          0, 0, 0, 1.68, 2.1, 1.23, -0.01, -0.25, 0.16,
          0, 0, 0, 0.9, 1.28, 0.83, 0.13, 0.15, 0.46,
          0, 0, 0, 0.44, 0.7, 0.48, 0, -0.23, -0.2,
          0, 0, 0, 0.2, 0.35, 0.18, -0.16, -0.53, -0.65,
          0, 0, 0, 0, 0.1, -0.15, -0.31, -0.37, -0.4,
          0, 0, 0, -0.28, -0.26, -0.38, -0.25, 0.11, 0.27,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      name: "nose.under",
      stations: { start: 22.5, end: 26 },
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
          0, 0, 0, -0.01, -0.01, -0.01, -0.01, 0, 0.02, 0.03, 0.04,
          0, 0, 0, -0.02, -0.03, -0.03, -0.02, 0, 0.04, 0.08, 0.1,
          0, 0, 0, -0.03, -0.05, -0.05, -0.03, 0.01, 0.07, 0.13, 0.16,
          0, 0, 0, -0.03, -0.05, -0.06, -0.04, 0.01, 0.09, 0.16, 0.2,
          0, 0, 0, -0.03, -0.05, -0.06, -0.04, 0.02, 0.1, 0.18, 0.23,
          0, 0, 0, -0.02, -0.04, -0.05, -0.03, 0.02, 0.1, 0.18, 0.22,
          0, 0, 0, -0.01, -0.03, -0.04, -0.02, 0.02, 0.09, 0.16, 0.19,
          0, 0, 0, -0.01, -0.02, -0.02, -0.01, 0.02, 0.07, 0.12, 0.14,
          0, 0, 0, 0, -0.01, -0.01, -0.01, 0.01, 0.04, 0.07, 0.09,
          0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.03, 0.03,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
    {
      // Carry the dorsum's and the sidewalls' skin up to the cap's start,
      // handing the sides over to the floor's and the lobule's nets on their own fade.
      name: "nose.side",
      stations: { start: 3, end: 26 },
      phases: { start: -2.3916, end: 2.3916 },
      axis: AutoMovieHumanF1Placement.direction("nose.side.axis"),
      turn: AutoMovieHumanF1Placement.direction("nose.side.turn"),
      rows: 26,
      columns: 49,
      heights: AutoMovieHumanConicRelief.mirrored(
        26,
        49,
        [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0.07, 0.04, -0.02, -0.06, 0.05, 0.29, 0.59, 0.81, 0.83, 0.55, 0.09, -0.16, -0.18, -0.11, 0, 0.04, -0.01, -0.08, -0.12, -0.12, -0.11, -0.1,
          0, 0, 0, 0.16, 0.12, 0, -0.13, 0.01, 0.43, 0.97, 1.41, 1.55, 1.2, 0.44, -0.08, -0.21, -0.14, 0.07, 0.07, -0.09, -0.25, -0.31, -0.3, -0.28, -0.28,
          0, 0, 0, 0.21, 0.19, 0.07, -0.19, -0.17, 0.22, 0.79, 1.32, 1.65, 1.55, 0.95, 0.33, 0.02, -0.01, 0.21, 0.11, -0.23, -0.46, -0.53, -0.51, -0.49, -0.48,
          0, 0, 0, 0.2, 0.2, 0.11, -0.29, -0.43, -0.14, 0.37, 0.92, 1.38, 1.58, 1.32, 0.8, 0.39, 0.23, 0.38, 0.19, -0.3, -0.62, -0.72, -0.7, -0.69, -0.69,
          0, 0, 0, 0.11, 0.12, 0.08, -0.45, -0.68, -0.45, 0.01, 0.57, 1.11, 1.51, 1.54, 1.22, 0.84, 0.58, 0.62, 0.36, -0.22, -0.65, -0.83, -0.86, -0.85, -0.85,
          0, 0, 0, 0.02, 0.04, 0.02, -0.62, -0.84, -0.62, -0.16, 0.4, 1, 1.51, 1.73, 1.59, 1.28, 0.99, 0.86, 0.55, -0.02, -0.54, -0.86, -0.95, -0.95, -0.94,
          0, 0, 0, 0.01, 0.07, 0.04, -0.69, -0.88, -0.64, -0.2, 0.37, 0.99, 1.55, 1.85, 1.8, 1.55, 1.23, 0.96, 0.65, 0.19, -0.36, -0.83, -0.98, -0.95, -0.92,
          0, 0, 0, 0.11, 0.23, 0.15, -0.61, -0.8, -0.55, -0.13, 0.4, 1, 1.53, 1.8, 1.74, 1.5, 1.16, 0.83, 0.57, 0.27, -0.21, -0.77, -0.95, -0.84, -0.75,
          0, 0, 0, 0.23, 0.37, 0.28, -0.41, -0.64, -0.4, -0.01, 0.43, 0.92, 1.34, 1.52, 1.42, 1.18, 0.86, 0.54, 0.35, 0.18, -0.18, -0.73, -0.87, -0.59, -0.42,
          0, 0, 0, 0.3, 0.42, 0.29, -0.18, -0.46, -0.23, 0.1, 0.41, 0.73, 1.01, 1.1, 0.99, 0.77, 0.5, 0.24, 0.11, 0.02, -0.24, -0.68, -0.71, -0.23, 0.04,
          0, 0, 0, 0.38, 0.43, 0.16, -0.04, -0.3, -0.1, 0.2, 0.37, 0.55, 0.7, 0.73, 0.62, 0.44, 0.22, 0.03, -0.05, -0.1, -0.27, -0.57, -0.46, 0.2, 0.56,
          0, 0, 0, 0.53, 0.58, 0.04, -0.04, -0.2, -0.07, 0.26, 0.39, 0.48, 0.53, 0.51, 0.4, 0.25, 0.07, -0.06, -0.11, -0.12, -0.2, -0.35, -0.15, 0.57, 0.98,
          0, 0, 0, 0.75, 0.94, 0.12, -0.07, -0.16, -0.14, 0.21, 0.4, 0.47, 0.49, 0.43, 0.32, 0.17, 0.03, -0.04, -0.07, -0.05, -0.06, -0.09, 0.09, 0.7, 1.08,
          0, 0, 0, 0.91, 1.22, 0.33, 0, -0.13, -0.26, 0.02, 0.26, 0.39, 0.42, 0.37, 0.27, 0.14, 0.04, 0.01, 0.01, 0.03, 0.03, 0.05, 0.14, 0.52, 0.8,
          0, 0, 0, 0.84, 1.07, 0.43, 0.14, -0.05, -0.32, -0.18, 0.01, 0.18, 0.27, 0.26, 0.19, 0.11, 0.04, 0.04, 0.05, 0.04, 0.01, 0.01, 0.01, 0.19, 0.37,
          0, 0, 0, 0.5, 0.62, 0.36, 0.21, 0.07, -0.23, -0.25, -0.14, 0, 0.12, 0.13, 0.1, 0.06, 0.02, 0.03, 0.04, 0.01, -0.04, -0.08, -0.13, -0.08, 0.01,
          0, 0, 0, 0.14, 0.2, 0.19, 0.16, 0.14, -0.03, -0.14, -0.11, -0.03, 0.05, 0.07, 0.05, 0.04, 0.03, 0.03, 0.03, 0.01, -0.03, -0.07, -0.14, -0.16, -0.15,
          0, 0, 0, -0.05, -0.01, 0.06, 0.07, 0.13, 0.13, 0.06, 0.03, 0.05, 0.08, 0.09, 0.07, 0.06, 0.05, 0.04, 0.04, 0.03, 0.03, 0.02, -0.04, -0.11, -0.14,
          0, 0, 0, -0.09, -0.07, -0.01, 0.01, 0.06, 0.15, 0.16, 0.13, 0.12, 0.11, 0.11, 0.1, 0.08, 0.06, 0.05, 0.05, 0.06, 0.08, 0.09, 0.05, -0.03, -0.06,
          0, 0, 0, -0.04, -0.04, -0.02, -0.01, 0.01, 0.06, 0.1, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03, 0.03, 0.04, 0.05, 0.06, 0.05, 0.01, -0.01,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ],
      ),
    },
  ],
};
