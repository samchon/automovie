import type { IHumanNasalFamilyParams } from "../native-body/placement/IHumanNasalFamilyParams";
import { buildHumanHeadRings } from "./head-section/buildHumanHeadRings";

// The first closed section also drives the open lead to the nasal floor.
const mouth = [
  [5.14, -1.62, 0.3172], [-3.12, 3.84, 0.4779],
  [-6.49, 2.04, 0.3855], [4.09, -4.59, 0.283],
] as const;

/**
 * f1's nostril tape wall on the +Z side; the other side is its mirror image in the median plane z = 0, which f1's reference satisfies exactly.
 *
 * Frame: the figure's absolute reference pose, millimetres, forward +X, up +Y, +Z the reference's left. The path runs
 * through `centres` with a turn of half length `halves` at each joint; stations are arclength from the first centre and each
 * section lies in the plane normal to the path, charted by `u` (carried from `up` by the path's rotations) and `v`.
 *
 * Every row of `values` is one section field of `AutoMovieHumanConicSection` at the shared `knots`, a natural cubic between
 * them: the section is a chain of conics through its four extremes, fitted to the convex hull of the reference skin
 * (the path of a taut tape).
 *
 * Source: the f1 reference head cut by this path's own planes over stations 9 to 13 mm, 17 sections 0.25 mm apart, every
 * second one withheld from the fit. Fitted offline by `test/src/reference-conics/FamilyConicBody.ts` (joint least squares over
 * all sections). Regenerated through the engine's view loft from these numbers alone, the vertices of each section's hull lie
 * 0.19 mm from it on average and at most 1.46 mm; what lies inside that hull is not modelled. 39 independent numbers.
 *
 * Corrected knot: the mouth at 9 mm, and the lead at 0 to 6 mm that carries it out of the nose, followed a reference artifact, not the
 * nostril. The reference's nostril is a closed level loop only from 1,551 mm up, about 10 by 8 mm at its mouth and 127.7 mm forward at
 * its front (`FamilyConicScan.ts nostril`, as `FamilyConicBody.ts` records it). The plane of knot 9, normal to a path that rises 20 mm in 21.5 mm and leans 8 mm back, rises forward
 * from 1,546.5 to 1,551.8 mm and is above 1,551 mm only in front of x 129.4 mm, past the loop's front: it cut no nostril, and its hull was
 * the open floor inside the fit's clip box (x 114 to 130 mm), 14.3 by 9.7 mm, its front extreme at x 131.4 mm and 1.25 mm from its +v
 * extreme across `v` (4.86 against 6.11). Drawn in by the rim's blend (`AutoMovieHumanF1.ts`, `drawnIn`, toward the extremes' mean)
 * that quarter closed to 0.35 mm and drew each nostril's opening as a pointed lens (`nose.front`, `nose.low-oblique`). Knot 11 is the
 * first whose plane cuts the loop (its front extreme at x 127.8 mm, the loop's 127.7), so the mouth and the lead carry its
 * section; the flare that `NOSTRIL_SPREAD_MM` drew out over 2 mm is gone with it.
 */
export const HUMAN_F1_NOSTRIL: IHumanNasalFamilyParams = {
  name: "nostril",
  halves: [],
  depth: 0,
  ...buildHumanHeadRings([
    [0, ...mouth], [3, ...mouth], [6, ...mouth], [9, ...mouth], [11, ...mouth],
    [13, [5.09, -2.06, 0.3193], [-4.01, 3.72, 0.4724], [-5.87, 1.12, 0.3368], [3.07, -4.43, 0.4845]],
  ]),

  // The part closes in a point at `tip`, a station placed by anatomy; its cap starts at `from`.
  tips: [null, { from: 13, tip: 16 }],
};
