import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";

/**
 * Solve the RHS and apply the current iterate's Schur complement in standard
 * IEEE-754 binary64 arithmetic (Clarabel.rs b6aa042,
 * `src/solver/implementations/default/solver.rs`).
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the step
 */
export function solveQuadraticStepWithSchur(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  reading: IAutoMovieMeasureQuadraticState.IResult,
  solve: (rhs: Float64Array) => Float64Array | undefined,
  constant: Float64Array,
  sigma: number,
  mu: number,
  damping: number,
  prepareSchur: () => IQuadraticStepSchur,
  { rhs, offset, direction }: IQuadraticStepWorkspace,
  affine?: IAutoMovieQuadraticState,
  precomputed?: Float64Array,
): IAutoMovieQuadraticState | undefined {
  const n: number = data.n;
  const m: number = data.m;
  const equalities: number = data.equalities;
  const contraction: number = 1 - sigma;
  const negContraction: number = -contraction;

  const stateS: Float64Array = state.s;
  const stateZ: Float64Array = state.z;
  let variable: Float64Array | undefined = precomputed;
  if (variable === undefined) {
    const rx: Float64Array = reading.rx;
    const rz: Float64Array = reading.rz;
    for (let column: number = 0; column < n; column++)
      rhs[column] = contraction * rx[column]!;

    if (affine === undefined) {
      for (let row: number = 0; row < equalities; row++)
        rhs[n + row] = offset[row]! + negContraction * rz[row]!;
      for (let row: number = equalities; row < m; row++) {
        const off: number = stateS[row]!;
        offset[row] = off;
        rhs[n + row] = off + negContraction * rz[row]!;
      }
    } else {
      const affineS: Float64Array = affine.s;
      const affineZ: Float64Array = affine.z;
      const negSigmaMu: number = -sigma * mu;
      for (let row: number = 0; row < equalities; row++)
        rhs[n + row] = offset[row]! + negContraction * rz[row]!;
      for (let row: number = equalities; row < m; row++) {
        const zr: number = stateZ[row]!;
        const off: number =
          (stateS[row]! * zr +
            damping * affineS[row]! * affineZ[row]! +
            negSigmaMu) /
          zr;
        offset[row] = off;
        rhs[n + row] = off + negContraction * rz[row]!;
      }
    }

    variable = solve(rhs);
    if (variable === undefined) return undefined;
  }
  let rk: number = state.tau * state.kappa - sigma * mu;
  if (affine !== undefined) rk += damping * affine.tau * affine.kappa;
  const { normalizedHessian, denominator }: IQuadraticStepSchur = prepareSchur();

  let num: number = contraction * reading.rt - rk / state.tau;
  const dataQ: Float64Array = data.q;
  const dataB: Float64Array = data.b;
  for (let column: number = 0; column < n; column++) {
    const vCol: number = variable[column]!;
    num += (dataQ[column]! + 2 * normalizedHessian[column]!) * vCol;
  }
  for (let row: number = 0; row < m; row++)
    num += dataB[row]! * variable[n + row]!;
  const tau: number = num / denominator;
  const kappa: number = -(rk + state.kappa * tau) / state.tau;

  // All affine components have now been read into the combined RHS.
  const { x, z, s }: IAutoMovieQuadraticState = direction;
  for (let column: number = 0; column < n; column++)
    x[column] = variable[column]! + tau * constant[column]!;
  for (let row: number = 0; row < m; row++) {
    const zRow: number = variable[n + row]! + tau * constant[n + row]!;
    z[row] = zRow;
    if (row >= equalities)
      s[row] = -offset[row]! - (stateS[row]! / stateZ[row]!) * zRow;
  }

  direction.tau = tau;
  direction.kappa = kappa;
  return direction;
}
