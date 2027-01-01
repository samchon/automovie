import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import { SAFE_OPERAND_BOUND } from "../SAFE_OPERAND_BOUND";
import { SPLIT_FACTOR } from "../SPLIT_FACTOR";
import { addCompensatedProduct } from "../addCompensatedProduct";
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
  { rhs, offset, direction, sum }: IQuadraticStepWorkspace,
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

  // As in the denominator, opposing bound multipliers can dwarf the
  // homogeneous residual. Keep the product tails through the whole dot.
  sum[0] = -rk / state.tau;
  sum[1] = 0;
  addCompensatedProduct(sum, 0, contraction, reading.rt);
  const dataQ: Float64Array = data.q;
  const dataB: Float64Array = data.b;
  for (let column: number = 0; column < n; column++) {
    const vCol: number = variable[column]!;
    addCompensatedProduct(sum, 0, dataQ[column]!, vCol);
    addCompensatedProduct(sum, 0, 2 * normalizedHessian[column]!, vCol);
  }
  for (let row: number = 0; row < m; row++)
    addCompensatedProduct(sum, 0, dataB[row]!, variable[n + row]!);
  const tau: number = (sum[0]! + sum[1]!) / denominator;
  const kappa: number = -(rk + state.kappa * tau) / state.tau;

  // All affine components have now been read into the combined RHS.
  const { x, z, s }: IAutoMovieQuadraticState = direction;
  for (let column: number = 0; column < n; column++)
    x[column] = variable[column]! + tau * constant[column]!;
  // The paired predictor and the in-place corrector can share one
  // split of this step's tau across the bounded row products.
  const bounded: boolean =
    (precomputed !== undefined || affine === direction) &&
    typeof m === "number" &&
    m > 1 &&
    Math.abs(tau) <= SAFE_OPERAND_BOUND;
  let tauHigh: number = 0;
  let tauLow: number = 0;
  if (bounded) {
    const splitTau: number = SPLIT_FACTOR * tau;
    tauHigh = splitTau - (splitTau - tau);
    tauLow = tau - tauHigh;
  }
  for (let row: number = 0; row < m; row++) {
    sum[0] = variable[n + row]!;
    sum[1] = 0;
    const c: number = constant[n + row]!;
    if (bounded && typeof c === "number" && Math.abs(c) <= SAFE_OPERAND_BOUND) {
      const splitC: number = SPLIT_FACTOR * c;
      const cHigh: number = splitC - (splitC - c);
      const cLow: number = c - cHigh;
      const product: number = tau * c;
      const productError: number =
        tauLow * cLow - (product - tauHigh * cHigh - tauLow * cHigh - tauHigh * cLow);
      const high: number = sum[0]!;
      const whole: number = high + product;
      const virtual: number = whole - high;
      sum[0] = whole;
      sum[1] += high - (whole - virtual) + (product - virtual) + productError;
    } else addCompensatedProduct(sum, 0, tau, c);
    const zRow: number = sum[0]! + sum[1]!;
    z[row] = zRow;
    if (row >= equalities)
      s[row] = -offset[row]! - (stateS[row]! / stateZ[row]!) * zRow;
  }

  direction.tau = tau;
  direction.kappa = kappa;
  return direction;
}
