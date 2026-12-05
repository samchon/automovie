import { type IAutoMovieCurveBoundary64 } from "@automovie/interface";

import { assertCurve64 } from "./assertCurve64";

/**
 * Check a named cubic boundary and its longitudinal derivative field.
 *
 * The section's name equals the boundary id, and its phase widths sum to one
 * turn. `fullJ` holds one four-control derivative span per section span, in
 * millimetres per longitudinal millimetre.
 */
export function assertCurveBoundary64(
  boundary: IAutoMovieCurveBoundary64,
): void {
  if (!boundary.id.trim())
    throw new Error("A named canonical cubic boundary is required");
  assertCurve64(boundary.section);
  if (
    boundary.section.name !== boundary.id ||
    !boundary.section.closed ||
    boundary.section.phaseUnit !== "turn" ||
    boundary.section.phaseIntervals.reduce(
      (s: number, w: number): number => s + w,
      0,
    ) !== 1
  )
    throw new Error("Invalid full physical boundary units or identity");
  if (boundary.fullJ.length !== boundary.section.spans.length)
    throw new Error("Complete physical derivative spans required");
}
