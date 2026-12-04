import type { QuadraticData } from "./QuadraticData";
import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import { roundQuadraticVector } from "./roundQuadraticVector";
import { multiplyHessian } from "./multiplyHessian";
import { scaledNorm } from "./scaledNorm";
import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/** Measure the iterate and write its unnormalized Hessian product. */
export function measureQuadraticIterate(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  { gradient, constraints, rx, rz, px, dots, metrics }: IQuadraticResiduals,
): IAutoMovieMeasureQuadraticState.IResult {
  gradient.fill(0);
  constraints.fill(0);
  for (let row: number = 0; row < data.m; row++)
    constraints[2 * row] = state.s[row]!;
  for (let column: number = 0; column < data.n; column++) {
    const x: number = state.x[column]!;
    const end: number = data.columns[column + 1]!;
    for (let at: number = data.columns[column]!; at < end; at++) {
      const row: number = data.rows[at]!;
      const weight: number = data.values[at]!;
      AutoMovieEngineMath.addQuadraticProduct(
        gradient,
        column,
        -weight,
        state.z[row]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(constraints, row, weight, x);
    }
  }
  roundQuadraticVector(gradient, rx);
  roundQuadraticVector(constraints, rz);
  multiplyHessian(data, state.x, px, gradient);
  dots.fill(0);
  for (let column: number = 0; column < data.n; column++) {
    AutoMovieEngineMath.addQuadraticProduct(
      dots,
      0,
      data.q[column]!,
      state.x[column]!,
    );
    AutoMovieEngineMath.addQuadraticProduct(
      dots,
      3,
      px[column]!,
      state.x[column]!,
    );
  }
  for (let row: number = 0; row < data.m; row++) {
    AutoMovieEngineMath.addQuadraticProduct(
      dots,
      1,
      data.b[row]!,
      state.z[row]!,
    );
    AutoMovieEngineMath.addQuadraticProduct(
      dots,
      2,
      state.s[row]!,
      state.z[row]!,
    );
  }
  const nx: number = scaledNorm(state.x, data.d, false);
  const nz: number = scaledNorm(state.z, data.e, false) / data.c;
  const ns: number = scaledNorm(state.s, data.e, true);
  const primalInfeasibility: number =
    scaledNorm(rx, data.d, true) / data.c / Math.max(1, nz);
  const dualInfeasibility: number = Math.max(
    scaledNorm(px, data.d, true) / Math.max(1, nx),
    scaledNorm(rz, data.e, true) / Math.max(1, nx + ns),
  );
  for (let column: number = 0; column < data.n; column++) {
    AutoMovieEngineMath.addQuadraticProduct(
      gradient,
      column,
      -data.p[column]!,
      state.x[column]!,
    );
    AutoMovieEngineMath.addQuadraticProduct(
      gradient,
      column,
      -data.q[column]!,
      state.tau,
    );
    rx[column] = gradient[2 * column]! + gradient[2 * column + 1]!;
  }
  for (let row: number = 0; row < data.m; row++) {
    AutoMovieEngineMath.addQuadraticProduct(
      constraints,
      row,
      -data.b[row]!,
      state.tau,
    );
    rz[row] = constraints[2 * row]! + constraints[2 * row + 1]!;
  }

  // Keep low parts through cancellation, not merely through each isolated dot product.
  metrics.fill(0);
  for (let part: number = 0; part < 2; part++) {
    const quadratic: number = dots[6 + part]! / state.tau / state.tau / 2;
    AutoMovieEngineMath.addQuadraticProduct(
      metrics,
      0,
      dots[part]! / state.tau,
      1,
    );
    AutoMovieEngineMath.addQuadraticProduct(metrics, 0, quadratic, 1);
    AutoMovieEngineMath.addQuadraticProduct(
      metrics,
      1,
      -dots[2 + part]! / state.tau,
      1,
    );
    AutoMovieEngineMath.addQuadraticProduct(metrics, 1, -quadratic, 1);
    AutoMovieEngineMath.addQuadraticProduct(metrics, 2, dots[part]!, 1);
    AutoMovieEngineMath.addQuadraticProduct(metrics, 2, dots[2 + part]!, 1);
    AutoMovieEngineMath.addQuadraticProduct(
      metrics,
      2,
      dots[6 + part]! / state.tau,
      1,
    );
  }
  AutoMovieEngineMath.addQuadraticProduct(metrics, 2, state.kappa, 1);
  for (let part: number = 0; part < 2; part++) {
    AutoMovieEngineMath.addQuadraticProduct(metrics, 3, metrics[part]!, 1);
    AutoMovieEngineMath.addQuadraticProduct(
      metrics,
      3,
      -metrics[2 + part]!,
      1,
    );
  }
  const objective: number = (metrics[0]! + metrics[1]!) / data.c;
  const dualObjective: number = (metrics[2]! + metrics[3]!) / data.c;
  const gap: number = Math.abs(metrics[6]! + metrics[7]!) / data.c;
  return {
    rx,
    rz,
    rt: metrics[4]! + metrics[5]!,
    qx: dots[0]! + dots[1]!,
    bz: dots[2]! + dots[3]!,
    sz: dots[4]! + dots[5]!,
    xpx: dots[6]! + dots[7]!,
    objective,
    dualObjective,
    primalResidual:
      scaledNorm(rz, data.e, true) /
      state.tau /
      Math.max(1, data.normb + (nx + ns) / state.tau),
    dualResidual:
      scaledNorm(rx, data.d, true) /
      state.tau /
      data.c /
      Math.max(1, data.normq + (nx + nz) / state.tau),
    primalInfeasibility,
    dualInfeasibility,
    gap,
    relativeGap:
      gap /
      Math.max(1, Math.min(Math.abs(objective), Math.abs(dualObjective))),
    ratio: state.kappa / state.tau,
  };
}
