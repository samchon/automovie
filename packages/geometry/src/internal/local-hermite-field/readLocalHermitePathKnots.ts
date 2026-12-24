import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { assertCurve64 } from "../curve/engineCurve/assertCurve64";
import { compileNormalizedPhases64 } from "../curve/engineCurve/compileNormalizedPhases64";

/**
 * Admit one open millimetre cubic path with continuous span endpoints and read
 * its span knots as shares of the whole path.
 *
 * A path measured in turns or millimetres is divided by its own length in that
 * unit; one declared normalized must already cover one.
 */
export function readLocalHermitePathKnots(
  path: IAutoMovieCubicBezierCurve64,
): number[] {
  assertCurve64(path);
  if (
    path.type !== "cubicBezier" ||
    path.closed ||
    path.unit !== "mm"
  )
    throw new Error("Open millimetre cubic paths required");
  const whole: number =
    path.phaseUnit === "normalized"
      ? 1
      : path.phaseIntervals.reduce(
          (sum: number, width: number): number => sum + width,
          0,
        );
  const out: number[] = compileNormalizedPhases64(
    path.phaseIntervals.map((width: number): number => width / whole),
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
