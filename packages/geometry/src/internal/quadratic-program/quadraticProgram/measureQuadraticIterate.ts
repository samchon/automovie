import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import { SAFE_OPERAND_BOUND } from "../SAFE_OPERAND_BOUND";
import { SPLIT_FACTOR } from "../SPLIT_FACTOR";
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
  pair: Float64Array = new Float64Array(2),
  tails: Float64Array = new Float64Array(data.n + data.m),
  dualTails?: Float64Array,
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

  // The step right-hand side is idle while measuring. Use it to retain
  // the low parts until the homogeneous terms have been subtracted.
  tails.fill(0);
  for (let row: number = 0; row < m; row++) rz[row] = stateS[row]!;

  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    // Only the interior solver supplies a reusable result. Split its
    // bounded primal coordinate once for the entire sparse column.
    const safeX: boolean =
      into !== undefined && typeof x === "number" && Math.abs(x) <= SAFE_OPERAND_BOUND;
    let xHigh: number = 0;
    let xLow: number = 0;
    if (safeX) {
      const splitX: number = SPLIT_FACTOR * x;
      xHigh = splitX - (splitX - x);
      xLow = x - xHigh;
    }
    const start: number = columns[column]!;
    const end: number = columns[column + 1]!;
    // Nearly parallel active bounds can carry large opposing multipliers.
    // Keep their product and addition tails through the column reduction.
    sum[1] = 0;
    sum[0] = 0;
    for (let at: number = start; at < end; at++) {
      const row: number = rows[at]!;
      const weight: number = values[at]!;
      const negative: number = -weight;
      const z: number = stateZ[row]!;
      const bounded: boolean =
        safeX &&
        typeof weight === "number" &&
        typeof z === "number" &&
        Math.abs(weight) <= SAFE_OPERAND_BOUND &&
        Math.abs(z) <= SAFE_OPERAND_BOUND;
      let weightHigh: number = 0;
      if (bounded) {
        const splitWeight: number = SPLIT_FACTOR * weight;
        const splitZ: number = SPLIT_FACTOR * z;
        weightHigh = splitWeight - (splitWeight - weight);
        const zHigh: number = splitZ - (splitZ - z);
        // Subtract each signed high part separately to preserve zero signs.
        const negativeHigh: number = -weightHigh;
        addKnown(sum, negative, z, negativeHigh, negative - negativeHigh, zHigh, z - zHigh);
      } else addCompensatedProduct(sum, 0, negative, z);
      if (dualTails !== undefined) sum[1] -= weight * dualTails[row]!;
      pair[0] = rz[row]!;
      pair[1] = tails[n + row]!;
      if (bounded)
        addKnown(pair, weight, x, weightHigh, weight - weightHigh, xHigh, xLow);
      else addCompensatedProduct(pair, 0, weight, x);
      rz[row] = pair[0]!;
      tails[n + row] = pair[1]!;
    }
    rx[column] = sum[0]!;
    tails[column] = sum[1]!;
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

  // The certificate norms need the rounded unshifted equations. TwoSum
  // preserves what that rounding would otherwise discard before cancellation.
  for (let i = 0; i < n + m; ++i) {
    const equation = i < n ? rx : rz;
    const index = i < n ? i : i - n;
    const high = equation[index]!;
    const low = tails[i]!;
    const rounded = high + low;
    const virtual = rounded - high;
    tails[i] = high - (rounded - virtual) + (low - virtual);
    equation[index] = rounded;
  }
  sum.fill(0);
  pair.fill(0);
  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    addCompensatedProduct(sum, 0, dataQ[column]!, x);
    addCompensatedProduct(pair, 0, px[column]!, x);
  }
  const qHigh = sum[0]!;
  const qLow = sum[1]!;
  const qx = qHigh + qLow;
  const xpx = pair[0]! + pair[1]!;
  // Recover the remainder of the division before the quadratic cost
  // cancels the linear and bound costs in the homogeneous equation.
  const tau: number = state.tau;
  const energy = xpx / tau;
  addCompensatedProduct(pair, 0, -energy, tau);
  const remainder = (pair[0]! + pair[1]!) / tau;

  // The same cancellation enters both the dual objective and the next step.
  sum[1] = 0;
  sum[0] = 0;
  let sz: number = 0;
  for (let row: number = 0; row < m; row++) {
    const z: number = stateZ[row]!;
    addCompensatedProduct(sum, 0, dataB[row]!, z);
    if (dualTails !== undefined) sum[1] += dataB[row]! * dualTails[row]!;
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

  for (let column: number = 0; column < n; column++) {
    pair[0] = rx[column]!;
    pair[1] = tails[column]!;
    if (edges === undefined)
      addCompensatedProduct(pair, 0, -dataP[column]!, stateX[column]!);
    else addCompensatedProduct(pair, 0, -px[column]!, 1);
    addCompensatedProduct(pair, 0, -dataQ[column]!, tau);
    rx[column] = pair[0]! + pair[1]!;
  }
  for (let row: number = 0; row < m; row++) {
    pair[0] = rz[row]!;
    pair[1] = tails[n + row]!;
    addCompensatedProduct(pair, 0, -dataB[row]!, tau);
    rz[row] = pair[0]! + pair[1]!;
  }

  pair[0] = qHigh;
  pair[1] = qLow + remainder / 2;
  addCompensatedProduct(pair, 0, energy, 0.5);
  const objective: number = (pair[0]! + pair[1]!) / tau / data.c;
  sum[1] += remainder / 2;
  addCompensatedProduct(sum, 0, energy, 0.5);
  const dualObjective: number = -(sum[0]! + sum[1]!) / tau / data.c;
  // Combine both costs before rounding either one into the reported gap.
  addCompensatedProduct(sum, 0, pair[0]!, 1);
  sum[1] += pair[1]!;
  const gap: number = Math.abs(sum[0]! + sum[1]!) / tau / data.c;
  addCompensatedProduct(sum, 0, state.kappa, 1);
  const rt: number = sum[0]! + sum[1]!;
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

  // TwoProduct and TwoSum from addCompensatedProduct for bounded, pre-split operands.
  function addKnown(
    target: Float64Array,
    a: number,
    b: number,
    aHigh: number,
    aLow: number,
    bHigh: number,
    bLow: number,
  ): void {
    const product: number = a * b;
    const productError: number =
      aLow * bLow - (product - aHigh * bHigh - aLow * bHigh - aHigh * bLow);
    const high: number = target[0]!;
    const sum: number = high + product;
    const virtual: number = sum - high;
    target[0] = sum;
    target[1] += high - (sum - virtual) + (product - virtual) + productError;
  }
}
