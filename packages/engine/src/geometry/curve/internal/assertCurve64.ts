import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieCurvePrimitive64,
} from "@automovie/interface";

/*
 * Reject coefficient fields whose domain conditions fail before evaluation or
 * publication. Successful admission establishes complete coefficient counts
 * and a resolvable phase partition; it does not prove regularity, continuity,
 * nonintersection or visibility. Declared types own coordinate values.
 * Parameter curve: Complete caller-owned primitive; positions are millimetres.
 * Error when a coefficient count, phase partition or supported denominator
 * condition fails.
 */
export function assertCurve64(curve: IAutoMovieCurvePrimitive64): void {
  if (!curve.name.trim())
    throw new Error("Explicit curve identity, topology and units required");
  if (curve.type === "analyticOval") {
    if (curve.radiusU <= 0 || curve.radiusV <= 0)
      throw new Error("Invalid analytic oval");
    if (
      Math.abs(dot(curve.u, curve.u) - 1) > 64 * Number.EPSILON ||
      Math.abs(dot(curve.v, curve.v) - 1) > 64 * Number.EPSILON ||
      Math.abs(dot(curve.u, curve.v)) > 64 * Number.EPSILON
    )
      throw new Error("Orthonormal oval axes required");
    return;
  }
  const pieces: readonly (
    | AutoMovieCubicBezierControls3
    | IAutoMovieBernsteinCurvePiece64
  )[] = curve.type === "cubicBezier" ? curve.spans : curve.pieces;
  count(pieces);
  count(curve.phaseIntervals, pieces.length);
  let cumulative: number = 0;
  for (const width of curve.phaseIntervals) {
    const next: number = cumulative + width;
    // A width too small to advance the running sum leaves an unresolved
    // phase boundary.
    if (width <= 0 || next <= cumulative)
      throw new Error("Unresolved parameter partition");
    cumulative = next;
  }
  if (curve.type === "cubicBezier") return;
  for (const piece of curve.pieces) {
    if (piece.degree < 0) throw new Error("Invalid actual Bernstein degree");
    const coefficients: readonly Readonly<AutoMovieVector3Tuple>[] =
      piece.primitive === "polynomialBezier"
        ? piece.controls
        : piece.homogeneousNumerator;
    count(coefficients, piece.degree + 1);
    if (
      piece.parameterDomain !== undefined &&
      (piece.parameterDomain[0] !== 0 || piece.parameterDomain[1] !== 1)
    )
      throw new Error("Only normalized local domain supported");
    if (
      piece.qInterval !== undefined &&
      piece.qInterval[1] <= piece.qInterval[0]
    )
      throw new Error("Invalid course interval");
    if (piece.primitive === "polynomialBezier") continue;
    count(piece.weights, piece.degree + 1);
    for (const w of piece.weights)
      if (w <= 0) throw new Error("Positive denominator coefficients required");
    if (piece.controls !== undefined) {
      count(piece.controls, coefficients.length);
      for (let i: number = 0; i < coefficients.length; i++)
        for (let k: number = 0; k < 3; k++) {
          const quotient: number = coefficients[i]![k]! / piece.weights[i]!;
          // The cached affine control must be the represented quotient; an
          // overflowed or underflowed quotient cannot confirm it.
          if (
            Math.abs(quotient) === Infinity ||
            (coefficients[i]![k] !== 0 && quotient === 0)
          )
            throw new Error("Unresolved rational cache quotient");
          const alias: number = piece.controls[i]![k]!;
          if (
            Math.abs(quotient - alias) >
            32 *
              Number.EPSILON *
              Math.max(Math.abs(quotient), Math.abs(alias), Number.MIN_VALUE)
          )
            throw new Error("Contradictory derived cache");
        }
    }
    if (piece.primitive === "rationalXZPolynomialYBezier")
      count(piece.polynomialYControls);
  }
}

/*
 * Require a nonempty coefficient row, of the expected count when one applies.
 */
function count(row: readonly unknown[], expected?: number): void {
  if (row.length === 0 || (expected !== undefined && row.length !== expected))
    throw new Error("Complete dense coefficients required");
}

/*
 * Euclidean dot product of two Cartesian tuples.
 */
function dot(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
