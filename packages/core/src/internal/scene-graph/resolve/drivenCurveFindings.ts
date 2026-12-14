import type {
  IAutoMovieConstraintError,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
} from "@automovie/interface";

/** Locate unusable keys in a curve before preparing its interpolation spans. */
export function drivenCurveFindings(
  curve: IAutoMovieDrivenCurve,
  path: string,
): readonly IAutoMovieConstraintError[] {
  if (curve.points.length === 0)
    return [{
      domain: "constraint",
      kind: "range",
      severity: "error",
      path: `${path}.points`,
      value: curve.points,
      expected: "At least one driven curve point.",
      reason: "driven driver curve.points must contain at least one point",
      fix: "Supply the curve's source and output keys.",
    }];

  const errors: IAutoMovieConstraintError[] = [];
  let previousSource: number | null = null;
  for (let i: number = 0; i < curve.points.length; ++i) {
    const point: IAutoMovieDrivenCurvePoint = curve.points[i]!;
    if (previousSource !== null && point.source <= previousSource)
      errors.push({
        domain: "constraint",
        kind: "temporal",
        severity: "error",
        path: `${path}.points[${i}].source`,
        value: point.source,
        expected: "Each source key strictly exceeds its predecessor.",
        reason: `driven driver curve.points source values must be strictly increasing, but point ${i} was ${point.source} after ${previousSource}`,
        fix: "Order the curve by source value and resolve duplicate sources.",
      });
    previousSource = point.source;
  }
  return errors;
}
