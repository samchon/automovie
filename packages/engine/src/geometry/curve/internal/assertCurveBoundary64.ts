import type { IAutoMovieCurveBoundary64 } from "@automovie/interface";

import { assertCurve64 } from "./assertCurve64";

/*
 * Admit a named closed cubic section and its complete longitudinal
 * first-variation control field. Section phase widths must sum exactly to one
 * turn; fullJ is measured per longitudinal millimetre.
 * Parameter boundary: Section positions in millimetres and matching mm-per-mm
 * first-variation controls.
 * Error on a missing identity, an unmatched span count or a section that is
 * not one closed turn.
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
