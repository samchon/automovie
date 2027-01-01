import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import { addCompensatedProduct } from "../addCompensatedProduct";
import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import type { QuadraticData } from "./QuadraticData";
import { scaledNorm } from "./scaledNorm";

/**
 * Measure the iterate and write its unnormalized Hessian product in standard
 * IEEE-754 binary64 arithmetic (Clarabel.rs b6aa042,
 * `src/solver/implementations/default/residuals.rs`).
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the residuals of
 * an iterate
 */
export function measureQuadraticIterate(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  { rx, rz, px }: IQuadraticResiduals,
  into?: IAutoMovieMeasureQuadraticState.IResult,
  sum: Float64Array = new Float64Array(2),
): IAutoMovieMeasureQuadraticState.IResult {
  const n: number = data.n;
  const m: number = data.m;
  const stateX: Float64Array = state.x;
  const stateS: Float64Array = state.s;
  const stateZ: Float64Array = state.z;
  const dataP: Float64Array = data.p;
  const dataQ: Float64Array = data.q;
  const dataB: Float64Array = data.b;
  const columns: Int32Array = data.columns;
  const rows: Int32Array = data.rows;
  const values: Float64Array = data.values;

  for (let row: number = 0; row < m; row++) rz[row] = stateS[row]!;

  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    const start: number = columns[column]!;
    const end: number = columns[column + 1]!;
    // Nearly parallel active bounds can carry large opposing multipliers.
    // Keep their product and addition tails through the column reduction.
    sum[1] = 0;
    sum[0] = 0;
    for (let at: number = start; at < end; at++) {
      const row: number = rows[at]!;
      const weight: number = values[at]!;
      addCompensatedProduct(sum, 0, -weight, stateZ[row]!);
      rz[row] = rz[row]! + weight * x;
    }
    rx[column] = sum[0]! + sum[1]!;
    px[column] = x * dataP[column]!;
  }
  const edges: QuadraticData["edges"] = data.edges;
  if (edges !== undefined) {
    for (let i: number = 0; i < edges.length; i++) {
      const { row, column, value } = edges[i]!;
      const xColumn: number = stateX[column]!;
      const xRow: number = stateX[row]!;
      px[row] = px[row]! + value * xColumn;
      px[column] = px[column]! + value * xRow;
    }
  }

  let qx: number = 0;
  let xpx: number = 0;
  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    qx += dataQ[column]! * x;
    xpx += px[column]! * x;
  }

  // The same cancellation enters both the dual objective and the next step.
  sum[1] = 0;
  sum[0] = 0;
  let sz: number = 0;
  for (let row: number = 0; row < m; row++) {
    const z: number = stateZ[row]!;
    addCompensatedProduct(sum, 0, dataB[row]!, z);
    sz += stateS[row]! * z;
  }

  const bz: number = sum[0]! + sum[1]!;
  const nx: number = scaledNorm(stateX, data.d, false);
  const nz: number = scaledNorm(stateZ, data.e, false) / data.c;
  const ns: number = scaledNorm(stateS, data.e, true);
  const primalInfeasibility: number =
    scaledNorm(rx, data.d, true) / data.c / Math.max(1, nz);
  const dualInfeasibility: number = Math.max(
    scaledNorm(px, data.d, true) / Math.max(1, nx),
    scaledNorm(rz, data.e, true) / Math.max(1, nx + ns),
  );

  const tau: number = state.tau;
  for (let column: number = 0; column < n; column++)
    rx[column] = rx[column]! - px[column]! - dataQ[column]! * tau;
  for (let row: number = 0; row < m; row++)
    rz[row] = rz[row]! - dataB[row]! * tau;

  const quadratic: number = xpx / tau / tau / 2;
  const objectiveRaw: number = qx / tau + quadratic;
  const dualObjectiveRaw: number = -bz / tau - quadratic;
  const objective: number = objectiveRaw / data.c;
  const dualObjective: number = dualObjectiveRaw / data.c;
  const gap: number = Math.abs(objectiveRaw - dualObjectiveRaw) / data.c;
  const rt: number = qx + bz + xpx / tau + state.kappa;
  const primalResidual: number =
    scaledNorm(rz, data.e, true) /
    tau /
    Math.max(1, data.normb + (nx + ns) / tau);
  const dualResidual: number =
    scaledNorm(rx, data.d, true) /
    tau /
    data.c /
    Math.max(1, data.normq + (nx + nz) / tau);
  const relativeGap: number =
    gap / Math.max(1, Math.min(Math.abs(objective), Math.abs(dualObjective)));
  const ratio: number = state.kappa / tau;

  if (into !== undefined) {
    into.rx = rx;
    into.rz = rz;
    into.rt = rt;
    into.qx = qx;
    into.bz = bz;
    into.sz = sz;
    into.xpx = xpx;
    into.objective = objective;
    into.dualObjective = dualObjective;
    into.primalResidual = primalResidual;
    into.dualResidual = dualResidual;
    into.primalInfeasibility = primalInfeasibility;
    into.dualInfeasibility = dualInfeasibility;
    into.gap = gap;
    into.relativeGap = relativeGap;
    into.ratio = ratio;
    return into;
  }
  return {
    rx,
    rz,
    rt,
    qx,
    bz,
    sz,
    xpx,
    objective,
    dualObjective,
    primalResidual,
    dualResidual,
    primalInfeasibility,
    dualInfeasibility,
    gap,
    relativeGap,
    ratio,
  };
}
