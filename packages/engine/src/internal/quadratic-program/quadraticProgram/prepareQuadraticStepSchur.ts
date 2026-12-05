import type { QuadraticData } from "./QuadraticData";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import { type IAutoMovieQuadraticState } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/** Prepare the common terms of the affine and combined Newton directions. */
export function prepareQuadraticStepSchur(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  constant: Float64Array,
  px: Float64Array | undefined,
  { normalizedHessian, sum }: IQuadraticStepWorkspace,
): IQuadraticStepSchur {
  sum.fill(0);
  AutoMovieEngineMath.addQuadraticProduct(sum, 0, state.kappa / state.tau, 1);
  for (let column: number = 0; column < data.n; column++) {
    const xi: number = state.x[column]! / state.tau;
    const ci: number = constant[column]!;
    const pxi: number = px ? px[column]! / state.tau : data.p[column]! * xi;
    normalizedHessian[column] = pxi;
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, -data.q[column]!, ci);
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, pxi, xi);
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, -2 * pxi, ci);
  }
  for (let row: number = 0; row < data.m; row++)
    AutoMovieEngineMath.addQuadraticProduct(
      sum,
      0,
      -data.b[row]!,
      constant[data.n + row]!,
    );
  return { normalizedHessian, denominator: sum[0]! + sum[1]! };
}
