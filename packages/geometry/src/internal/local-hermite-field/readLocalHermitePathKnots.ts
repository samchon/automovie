import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { assertCurve64 } from "../curve/engineCurve/assertCurve64";
import { compileNormalizedPhases64 } from "../curve/engineCurve/compileNormalizedPhases64";

/**
 * Admit one open normalized millimetre cubic path with continuous span
 * endpoints and read its normalized span knots.
 */
export function readLocalHermitePathKnots(
  path: IAutoMovieCubicBezierCurve64,
): number[] {
  assertCurve64(path);
  if (
    path.type !== "cubicBezier" ||
    path.closed ||
    path.phaseUnit !== "normalized" ||
    path.unit !== "mm"
  )
    throw new Error("Open normalized millimetre cubic paths required");
  const out: number[] = compileNormalizedPhases64(
    path.phaseIntervals,
    path.spans.length,
  );
  for (let k: number = 1; k < path.spans.length; k++)
    if (
      path.spans[k - 1]![3].some(
        (x: number, axis: number): boolean =>
          x !== path.spans[k]![0][axis],
      )
    )
      throw new Error(
        "A source path must have continuous span endpoints",
      );
  return out;
}
