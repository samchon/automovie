import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { AutoMovieHumanConicSection } from "../AutoMovieHumanConicSection";
import { AutoMovieHumanF1Joints } from "../AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Placement } from "../AutoMovieHumanF1Placement";

/*
 * f1's plate tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The course runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the course, charted by `u` (carried from `up` by the course's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference head cut by this course's own planes over stations 5.5 to 66 mm, 122 sections 0.5 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). 77 independent numbers.
 *
 * The rim (rows 4, 5, 8 and 9: the -v extreme and the shoulders of the two arcs beside it) is refitted out to the helix's edge, the
 * other rows held at their stored values so the root's merge into the head keeps its walls: `plate --plate=stored --seed=stored --held
 * --hold-fields=0,1,2,3,6,7 --least=0,0,0.35,0.35 --plate-lens --plate-lobe=12,14,20 --plate-rim=0`. Free, the rim's two shoulders
 * closed to a knife edge (rho near 0.1) and the lens's thin end folded on itself through 178 to 180 degrees along the rim; held at
 * rho 0.35 or more, the rim is a rolled edge about a millimetre round, the lateral face's helix and the cranial face meeting over it.
 * Regenerated through the engine's view loft from these numbers alone, the reference skin's cut vertices lie 0.63 mm from it on
 * average and at most 3.99 mm (the largest under the helix's top curl, where the hull bridges the overhang); the root's merge meets the
 * head at 17.7 degrees at least, and no wall folds.
 */
export const AutoMovieHumanF1Plate: IAutoMovieHumanConicLoft.IFamily = {
  name: "plate",
  centres: AutoMovieHumanF1Joints.plate,
  halves: [4, 8, 4],
  up: AutoMovieHumanF1Placement.direction("plate.up"),
  // The chart's roll about the course, radians at its own knots (`AutoMovieHumanConicLoft.IFamily.roll`).
  roll: {
    knots: [6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66],
    values: [
      2.0608, 2.0708, 1.9408, 1.7708, 1.6708, 1.6108, 1.5708, 1.5008, 1.4908,
      1.5608, 1.6208, 1.7508, 1.9008, 2.0708, 2.2508, 2.3908,
    ],
  },
  layout: AutoMovieHumanConicSection.lens(0),
  knots: [5.5, 19.5, 35.75, 40.5, 48.5, 58.5, 66],
  values: [
    // front (+u) extreme: u, mm
    [1.25, 4.42, 4.39, 4.13, 5.72, 3.67, 2.73],
    // side (+v) extreme: u, mm
    [-0.59, 0.05, 1.5, -0.65, 1.2, 0.77, -0.93],
    // side (+v) extreme: v, mm
    [18.26, 18.8, 20.9, 19.12, 19, 18.08, 18.72],
    // back (-u) extreme: u, mm
    [-6.31, -3.59, -3.43, -4.75, -3.05, -3.99, -6.04],
    // side (-v) extreme: u, mm
    [-4.3, 2.6, -0.05, 1.66, 3.95, 0.88, -4.47],
    // side (-v) extreme: v, mm
    [-8.47, -13.92, -16.38, -17.68, -17.04, -18.76, -15.49],
    // shoulder rho of the arc after anchor 0, share
    [0.7382, 0.7443, 0.6057, 0.6477, 0.7169, 0.5504, 0.4079],
    // shoulder rho of the arc after anchor 1, share
    [0.5685, 0.3109, 0.7178, 0.6376, 0.4437, 0.4457, 0.5833],
    // shoulder rho of the arc after anchor 2, share
    [0.3912, 0.35, 0.6161, 0.35, 0.4771, 0.534, 0.4532],
    // shoulder rho of the arc after anchor 3, share
    [0.35, 0.5601, 0.6667, 0.6918, 0.85, 0.4505, 0.3517],
  ],

  // Phases round the part stand at most this far apart, mm (`AutoMovieHumanConicLoft.IFamily.pitch`).
  pitch: 1.5,

  // The largest turn of a ring between two neighbouring phases, radians (`AutoMovieHumanConicLoft.IFamily.turn`). Carried out to the
  // rim, the lens's thin -v end turns through about 180 degrees within a few phases 1.5 mm apart, and its rings stood as terraces and a
  // saw-toothed edge along the rim (`ear.high-oblique`, `ear.left`); spaced so that no ring turns by more than 0.1 rad between two
  // phases, the edge is smooth. The same cause and remedy as the toes' and the fingers' (`TOE_TURN`, `FINGER_TURN`).
  turn: 0.1,

  // The part closes in a point at `tip`, the station where the reference's own loop vanishes; its cap starts at `from`.
  tips: [
    { from: 5.5, tip: 2.5 },
    { from: 66, tip: 69.13 },
  ],
};
