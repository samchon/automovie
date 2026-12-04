import type { QuadraticData } from "./QuadraticData";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/** Solve the RHS and apply the current iterate's Schur complement. */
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
  { rhs, offset, pair, sum, direction }: IQuadraticStepWorkspace,
  affine?: IAutoMovieQuadraticState,
): IAutoMovieQuadraticState | undefined {
  const contraction: number = 1 - sigma;
  for (let column: number = 0; column < data.n; column++)
    rhs[column] = contraction * reading.rx[column]!;
  for (let row: number = 0; row < data.m; row++) {
    if (row >= data.equalities) {
      if (affine === undefined) offset[row] = state.s[row]!;
      else {
        pair.fill(0);
        AutoMovieEngineMath.addQuadraticProduct(
          pair,
          0,
          state.s[row]!,
          state.z[row]!,
        );
        AutoMovieEngineMath.addQuadraticProduct(
          pair,
          0,
          damping * affine.s[row]!,
          affine.z[row]!,
        );
        AutoMovieEngineMath.addQuadraticProduct(pair, 0, -sigma, mu);
        offset[row] = (pair[0]! + pair[1]!) / state.z[row]!;
      }
    }
    pair[0] = offset[row]!;
    pair[1] = 0;
    AutoMovieEngineMath.addQuadraticProduct(
      pair,
      0,
      -contraction,
      reading.rz[row]!,
    );
    rhs[data.n + row] = pair[0]! + pair[1]!;
  }
  const variable: Float64Array | undefined = solve(rhs);
  if (variable === undefined) return undefined;
  pair.fill(0);
  AutoMovieEngineMath.addQuadraticProduct(pair, 0, state.tau, state.kappa);
  AutoMovieEngineMath.addQuadraticProduct(pair, 0, -sigma, mu);
  if (affine !== undefined)
    AutoMovieEngineMath.addQuadraticProduct(
      pair,
      0,
      damping * affine.tau,
      affine.kappa,
    );
  const rk: number = pair[0]! + pair[1]!;
  const { normalizedHessian, denominator } = prepareSchur();
  const numerator: Float64Array = sum;
  numerator.fill(0);
  AutoMovieEngineMath.addQuadraticProduct(
    numerator,
    0,
    contraction,
    reading.rt,
  );
  AutoMovieEngineMath.addQuadraticProduct(numerator, 0, -rk / state.tau, 1);
  for (let column: number = 0; column < data.n; column++) {
    AutoMovieEngineMath.addQuadraticProduct(
      numerator,
      0,
      data.q[column]!,
      variable[column]!,
    );
    AutoMovieEngineMath.addQuadraticProduct(
      numerator,
      0,
      2 * normalizedHessian[column]!,
      variable[column]!,
    );
  }
  for (let row: number = 0; row < data.m; row++)
    AutoMovieEngineMath.addQuadraticProduct(
      numerator,
      0,
      data.b[row]!,
      variable[data.n + row]!,
    );
  const tau: number = (numerator[0]! + numerator[1]!) / denominator;
  pair[0] = rk;
  pair[1] = 0;
  AutoMovieEngineMath.addQuadraticProduct(pair, 0, state.kappa, tau);
  const kappa: number = -(pair[0]! + pair[1]!) / state.tau;
  // All affine components have now been read into the combined RHS.
  const { x, z, s }: IAutoMovieQuadraticState = direction;
  for (let column: number = 0; column < data.n; column++) {
    pair[0] = variable[column]!;
    pair[1] = 0;
    AutoMovieEngineMath.addQuadraticProduct(pair, 0, tau, constant[column]!);
    x[column] = pair[0]! + pair[1]!;
  }
  for (let row: number = 0; row < data.m; row++) {
    pair[0] = variable[data.n + row]!;
    pair[1] = 0;
    AutoMovieEngineMath.addQuadraticProduct(
      pair,
      0,
      tau,
      constant[data.n + row]!,
    );
    z[row] = pair[0]! + pair[1]!;
    if (row >= data.equalities) {
      pair[0] = -offset[row]!;
      pair[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(
        pair,
        0,
        -state.s[row]! / state.z[row]!,
        z[row]!,
      );
      s[row] = pair[0]! + pair[1]!;
    }
  }

  direction.tau = tau;
  direction.kappa = kappa;
  return direction;
}
