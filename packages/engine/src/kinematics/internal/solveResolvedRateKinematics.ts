import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import {
  addQuadraticProductMath,
} from "../../math/internal/addQuadraticProductMath";
import type { AutoMovieEngineKinematicsTypes } from "../AutoMovieEngineKinematicsTypes";

/*
 * Solve the current square differential kinematics J(q) qdot = goalRate. Rows
 * and the matching goal rate use the same task frame and physical unit; each
 * column uses its actual coordinate unit, so output is that unit/second.
 * Positive rowScale divides both sides of each row, for example the current
 * chain length for metre rows and one for radian rows. It changes neither the
 * equality nor the coordinate rates and never weights a residual fit. Keep all
 * supplied numeric rows and vectors unchanged until return.
 *
 * The caller owns an actual analytic Jacobian and goal derivative on one smooth
 * branch. Uncontrolled ancestor/root motion must be included in that Jacobian
 * or subtracted from the goal rate in the same task frame. This numerical leaf
 * neither samples a pose nor proves that a supplied matrix is its derivative.
 * Active constraints, changing active sets, rectangular systems and unsupported
 * charts need the caller's explicit derivative fallback; no clamped or damped
 * answer is manufactured here.
 *
 * The existing LU owner's pivot refusal is retained, not interpreted as a
 * nonsingularity certificate. A solved result reports actual original-unit
 * residuals, scaled backward errors, an inverse-based infinity condition
 * estimate and the computed inverse defect. These are numerical diagnostics,
 * not certified forward-error bounds or a physical acceptance tolerance.
 * Parameter jacobian: Current nonempty square task-row/coordinate-column matrix.
 * Parameter goalRate: Current task derivative, in the same row units/second.
 * Parameter rowScale: Positive physical scale for each task row, unchanged during
 * the call.
 * Returns: Fresh rates/diagnostics, or an explicit unsupported, pivot-refused
 * or unrepresentable result.
 */
export function solveResolvedRateKinematics(
  jacobian: readonly (readonly number[])[],
  goalRate: readonly number[],
  rowScale: readonly number[],
): AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateResult {
  const size: number = jacobian.length;
  if (size === 0 || goalRate.length !== size || rowScale.length !== size)
    return { success: false, type: "unsupported" };
  for (let row: number = 0; row < size; ++row)
    if (jacobian[row]!.length !== size || rowScale[row]! <= 0)
      return { success: false, type: "unsupported" };

  const scaled: number[][] = jacobian.map(
    (row: readonly number[], index: number): number[] =>
      row.map((value: number): number => value / rowScale[index]!),
  );
  const right: number[] = goalRate.map(
    (value: number, row: number): number => value / rowScale[row]!,
  );
  for (let row: number = 0; row < size; ++row) {
    // Detects arithmetic overflow or underflow of the row scaling, not an
    // invalid input.
    if (overflowed(right[row]!) || (goalRate[row] !== 0 && right[row] === 0))
      return { success: false, type: "unrepresentable" };
    for (let column: number = 0; column < size; ++column)
      if (
        overflowed(scaled[row]![column]!) ||
        (jacobian[row]![column] !== 0 && scaled[row]![column] === 0)
      )
        return { success: false, type: "unrepresentable" };
  }
  const solve: ((right: readonly number[]) => number[]) | null =
    AutoMovieEngineMath.prepareLinearSystem(scaled);
  if (solve === null) return { success: false, type: "singular" };
  const velocity: number[] = solve(right);
  // Detects arithmetic overflow of the solved rate, not an invalid input.
  if (velocity.some(overflowed))
    return { success: false, type: "unrepresentable" };
  const inverse: number[][] = [];
  const identity: number[] = new Array<number>(size).fill(0);
  const inverseRows: number[] = new Array<number>(size).fill(0);
  for (let column: number = 0; column < size; ++column) {
    identity[column] = 1;
    const values: number[] = solve(identity);
    identity[column] = 0;
    // Detects arithmetic overflow of the inverse column, not an invalid input.
    if (values.some(overflowed))
      return { success: false, type: "unrepresentable" };
    inverse.push(values);
    for (let row: number = 0; row < size; ++row)
      inverseRows[row]! += Math.abs(values[row]!);
  }
  const scratch: Float64Array = new Float64Array(4);
  let matrixNorm: number = 0;
  for (const row of scaled)
    matrixNorm = Math.max(
      matrixNorm,
      row.reduce(
        (sum: number, value: number): number => sum + Math.abs(value),
        0,
      ),
    );
  const inverseNorm: number = Math.max(...inverseRows);
  const conditionEstimate: number = matrixNorm * inverseNorm;
  // Detects arithmetic overflow of the norm product, not an invalid input.
  if (overflowed(conditionEstimate))
    return { success: false, type: "unrepresentable" };
  let inverseDefect: number = 0;
  for (let row: number = 0; row < size; ++row) {
    let sum: number = 0;
    for (let column: number = 0; column < size; ++column) {
      dot(
        scratch,
        scaled[row]!,
        inverse[column]!,
        row === column ? -1 : 0,
        false,
      );
      sum += Math.abs(scratch[0]! + scratch[1]!);
    }
    inverseDefect = Math.max(inverseDefect, sum);
  }
  // Detects arithmetic overflow of the defect sum, not an invalid input.
  if (overflowed(inverseDefect))
    return { success: false, type: "unrepresentable" };

  const residual: number[] = [];
  const scaledResidual: number[] = [];
  let componentwiseBackwardError: number = 0;
  let residualNorm: number = 0;
  const velocityNorm: number = Math.max(
    ...velocity.map((value: number): number => Math.abs(value)),
  );
  const rightNorm: number = Math.max(
    ...right.map((value: number): number => Math.abs(value)),
  );
  for (let row: number = 0; row < size; ++row) {
    dot(scratch, jacobian[row]!, velocity, -goalRate[row]!);
    const error: number = scratch[0]! + scratch[1]!;
    const magnitude: number = scratch[2]! + scratch[3]!;
    // Detects arithmetic overflow of the residual sums, not an invalid input.
    if (overflowed(error) || overflowed(magnitude))
      return { success: false, type: "unrepresentable" };

    residual.push(error);
    componentwiseBackwardError = Math.max(
      componentwiseBackwardError,
      magnitude === 0
        ? error === 0
          ? 0
          : Infinity
        : Math.abs(error) / magnitude,
    );
    dot(scratch, scaled[row]!, velocity, -right[row]!, false);
    const scaledError: number = scratch[0]! + scratch[1]!;
    // Detects arithmetic overflow of the scaled residual, not an invalid input.
    if (overflowed(scaledError))
      return { success: false, type: "unrepresentable" };
    scaledResidual.push(scaledError);
    residualNorm = Math.max(residualNorm, Math.abs(scaledError));
  }
  const denominator: number = matrixNorm * velocityNorm + rightNorm;
  // Detects arithmetic overflow of the backward-error scale, not an invalid
  // input.
  if (overflowed(denominator))
    return { success: false, type: "unrepresentable" };
  const normwiseBackwardError: number =
    denominator === 0
      ? residualNorm === 0
        ? 0
        : Infinity
      : residualNorm / denominator;
  // A nonzero error against a zero magnitude has no relative size.
  if (
    componentwiseBackwardError === Infinity ||
    normwiseBackwardError === Infinity
  )
    return { success: false, type: "unrepresentable" };
  return {
    success: true,
    velocity,
    residual,
    scaledResidual,
    conditionEstimate,
    inverseDefect,
    componentwiseBackwardError,
    normwiseBackwardError,
  };
}

/*
 * Accumulate a signed dot; only original residuals also demand the absolute
 * denominator.
 */
function dot(
  scratch: Float64Array,
  row: readonly number[],
  values: readonly number[],
  constant: number,
  magnitude: boolean = true,
): void {
  scratch.fill(0);
  scratch[0] = constant;
  if (magnitude) scratch[2] = Math.abs(constant);
  for (let column: number = 0; column < row.length; ++column) {
    addQuadraticProductMath(scratch, 0, row[column]!, values[column]!);
    if (magnitude)
      addQuadraticProductMath(
        scratch,
        1,
        Math.abs(row[column]!),
        Math.abs(values[column]!),
      );
  }
}

/*
 * Whether a value computed from typed finite input left binary64's range. The
 * solver reports such a result as unrepresentable rather than return it.
 */
function overflowed(value: number): boolean {
  return Math.abs(value) === Infinity;
}
