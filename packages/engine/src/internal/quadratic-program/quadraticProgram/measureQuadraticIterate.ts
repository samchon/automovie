import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { addCompensatedProduct } from "../addCompensatedProduct";
import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import type { QuadraticData } from "./QuadraticData";
import { multiplyHessian } from "./multiplyHessian";
import { roundQuadraticVector } from "./roundQuadraticVector";
import { scaledNorm } from "./scaledNorm";

const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;
const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);

/** Measure the iterate and write its unnormalized Hessian product. */
export function measureQuadraticIterate(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  { gradient, constraints, rx, rz, px, dots, metrics }: IQuadraticResiduals,
  into?: IAutoMovieMeasureQuadraticState.IResult,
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

  constraints.fill(0);
  for (let row: number = 0; row < m; row++) constraints[2 * row] = stateS[row]!;

  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    const start: number = columns[column]!;
    const end: number = columns[column + 1]!;
    let gHigh: number = 0;
    let gLow: number = 0;
    if (start < end) {
      const xSmall: boolean = Math.abs(x) <= SAFE_OPERAND_BOUND;
      const splitX: number = SPLIT_FACTOR * x;
      const xHigh: number = splitX - (splitX - x);
      const xLow: number = x - xHigh;
      for (let at: number = start; at < end; at++) {
        const row: number = rows[at]!;
        const weight: number = values[at]!;
        const zRow: number = stateZ[row]!;
        const wSmall: boolean = Math.abs(weight) <= SAFE_OPERAND_BOUND;
        if (wSmall && xSmall && Math.abs(zRow) <= SAFE_OPERAND_BOUND) {
          const splitW: number = SPLIT_FACTOR * weight;
          const wHigh: number = splitW - (splitW - weight);
          const wLow: number = weight - wHigh;

          // 1) gradient[column] += (-weight) * zRow
          const negW: number = -weight;
          const negWHigh: number = -wHigh;
          const negWLow: number = negW - negWHigh;
          const p1: number = negW * zRow;
          const splitZ: number = SPLIT_FACTOR * zRow;
          const zHigh: number = splitZ - (splitZ - zRow);
          const zLow: number = zRow - zHigh;
          const e1: number =
            negWLow * zLow -
            (p1 -
              negWHigh * zHigh -
              negWLow * zHigh -
              negWHigh * zLow);
          const s1: number = gHigh + p1;
          const v1: number = s1 - gHigh;
          const se1: number = gHigh - (s1 - v1) + (p1 - v1);
          gHigh = s1;
          gLow += se1 + e1;

          // 2) constraints[row] += weight * x
          const p2: number = weight * x;
          const e2: number =
            wLow * xLow -
            (p2 - wHigh * xHigh - wLow * xHigh - wHigh * xLow);
          const slot: number = 2 * row;
          const cHigh: number = constraints[slot]!;
          const s2: number = cHigh + p2;
          const v2: number = s2 - cHigh;
          const se2: number = cHigh - (s2 - v2) + (p2 - v2);
          constraints[slot] = s2;
          constraints[slot + 1] += se2 + e2;
        } else {
          gradient[2 * column] = gHigh;
          gradient[2 * column + 1] = gLow;
          addCompensatedProduct(gradient, column, -weight, zRow);
          gHigh = gradient[2 * column]!;
          gLow = gradient[2 * column + 1]!;
          addCompensatedProduct(constraints, row, weight, x);
        }
      }
    }
    gradient[2 * column] = gHigh;
    gradient[2 * column + 1] = gLow;
    rx[column] = gHigh + gLow;
  }
  roundQuadraticVector(constraints, rz);
  multiplyHessian(data, stateX, px, gradient);

  let qxHigh: number = 0;
  let qxLow: number = 0;
  let xpxHigh: number = 0;
  let xpxLow: number = 0;
  for (let column: number = 0; column < n; column++) {
    const x: number = stateX[column]!;
    const q: number = dataQ[column]!;
    const p: number = px[column]!;
    if (
      Math.abs(x) <= SAFE_OPERAND_BOUND &&
      Math.abs(q) <= SAFE_OPERAND_BOUND &&
      Math.abs(p) <= SAFE_OPERAND_BOUND
    ) {
      const splitX: number = SPLIT_FACTOR * x;
      const xHigh: number = splitX - (splitX - x);
      const xLow: number = x - xHigh;

      const p1: number = q * x;
      const splitQ: number = SPLIT_FACTOR * q;
      const qHigh: number = splitQ - (splitQ - q);
      const qLow: number = q - qHigh;
      const e1: number =
        qLow * xLow - (p1 - qHigh * xHigh - qLow * xHigh - qHigh * xLow);
      const s1: number = qxHigh + p1;
      const v1: number = s1 - qxHigh;
      const se1: number = qxHigh - (s1 - v1) + (p1 - v1);
      qxHigh = s1;
      qxLow += se1 + e1;

      const p2: number = p * x;
      const splitP: number = SPLIT_FACTOR * p;
      const pHigh: number = splitP - (splitP - p);
      const pLow: number = p - pHigh;
      const e2: number =
        pLow * xLow - (p2 - pHigh * xHigh - pLow * xHigh - pHigh * xLow);
      const s2: number = xpxHigh + p2;
      const v2: number = s2 - xpxHigh;
      const se2: number = xpxHigh - (s2 - v2) + (p2 - v2);
      xpxHigh = s2;
      xpxLow += se2 + e2;
    } else {
      dots[0] = qxHigh;
      dots[1] = qxLow;
      dots[6] = xpxHigh;
      dots[7] = xpxLow;
      addCompensatedProduct(dots, 0, q, x);
      addCompensatedProduct(dots, 3, p, x);
      qxHigh = dots[0]!;
      qxLow = dots[1]!;
      xpxHigh = dots[6]!;
      xpxLow = dots[7]!;
    }
  }
  dots[0] = qxHigh;
  dots[1] = qxLow;
  dots[6] = xpxHigh;
  dots[7] = xpxLow;

  let bzHigh: number = 0;
  let bzLow: number = 0;
  let szHigh: number = 0;
  let szLow: number = 0;
  for (let row: number = 0; row < m; row++) {
    const z: number = stateZ[row]!;
    const b: number = dataB[row]!;
    const s: number = stateS[row]!;
    if (
      Math.abs(z) <= SAFE_OPERAND_BOUND &&
      Math.abs(b) <= SAFE_OPERAND_BOUND &&
      Math.abs(s) <= SAFE_OPERAND_BOUND
    ) {
      const splitZ: number = SPLIT_FACTOR * z;
      const zHigh: number = splitZ - (splitZ - z);
      const zLow: number = z - zHigh;

      const p1: number = b * z;
      const splitB: number = SPLIT_FACTOR * b;
      const bHigh: number = splitB - (splitB - b);
      const bLow: number = b - bHigh;
      const e1: number =
        bLow * zLow - (p1 - bHigh * zHigh - bLow * zHigh - bHigh * zLow);
      const s1: number = bzHigh + p1;
      const v1: number = s1 - bzHigh;
      const se1: number = bzHigh - (s1 - v1) + (p1 - v1);
      bzHigh = s1;
      bzLow += se1 + e1;

      const p2: number = s * z;
      const splitS: number = SPLIT_FACTOR * s;
      const sHigh: number = splitS - (splitS - s);
      const sLow: number = s - sHigh;
      const e2: number =
        sLow * zLow - (p2 - sHigh * zHigh - sLow * zHigh - sHigh * zLow);
      const s2: number = szHigh + p2;
      const v2: number = s2 - szHigh;
      const se2: number = szHigh - (s2 - v2) + (p2 - v2);
      szHigh = s2;
      szLow += se2 + e2;
    } else {
      dots[2] = bzHigh;
      dots[3] = bzLow;
      dots[4] = szHigh;
      dots[5] = szLow;
      addCompensatedProduct(dots, 1, b, z);
      addCompensatedProduct(dots, 2, s, z);
      bzHigh = dots[2]!;
      bzLow = dots[3]!;
      szHigh = dots[4]!;
      szLow = dots[5]!;
    }
  }
  dots[2] = bzHigh;
  dots[3] = bzLow;
  dots[4] = szHigh;
  dots[5] = szLow;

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
  const tauSmall: boolean = Math.abs(tau) <= SAFE_OPERAND_BOUND;
  const splitTau: number = SPLIT_FACTOR * tau;
  const tauHigh: number = splitTau - (splitTau - tau);
  const tauLow: number = tau - tauHigh;
  for (let column: number = 0; column < n; column++) {
    const negP: number = -dataP[column]!;
    const x: number = stateX[column]!;
    const negQ: number = -dataQ[column]!;
    const slot: number = 2 * column;
    if (
      tauSmall &&
      Math.abs(negP) <= SAFE_OPERAND_BOUND &&
      Math.abs(x) <= SAFE_OPERAND_BOUND &&
      Math.abs(negQ) <= SAFE_OPERAND_BOUND
    ) {
      let gHigh: number = gradient[slot]!;
      let gLow: number = gradient[slot + 1]!;

      const p1: number = negP * x;
      const splitP: number = SPLIT_FACTOR * negP;
      const pHigh: number = splitP - (splitP - negP);
      const pLow: number = negP - pHigh;
      const splitX: number = SPLIT_FACTOR * x;
      const xHigh: number = splitX - (splitX - x);
      const xLow: number = x - xHigh;
      const e1: number =
        pLow * xLow - (p1 - pHigh * xHigh - pLow * xHigh - pHigh * xLow);
      const s1: number = gHigh + p1;
      const v1: number = s1 - gHigh;
      const se1: number = gHigh - (s1 - v1) + (p1 - v1);
      gHigh = s1;
      gLow += se1 + e1;

      const p2: number = negQ * tau;
      const splitQ: number = SPLIT_FACTOR * negQ;
      const qHigh: number = splitQ - (splitQ - negQ);
      const qLow: number = negQ - qHigh;
      const e2: number =
        qLow * tauLow -
        (p2 - qHigh * tauHigh - qLow * tauHigh - qHigh * tauLow);
      const s2: number = gHigh + p2;
      const v2: number = s2 - gHigh;
      const se2: number = gHigh - (s2 - v2) + (p2 - v2);
      gHigh = s2;
      gLow += se2 + e2;

      gradient[slot] = gHigh;
      gradient[slot + 1] = gLow;
      rx[column] = gHigh + gLow;
    } else {
      addCompensatedProduct(gradient, column, negP, x);
      addCompensatedProduct(gradient, column, negQ, tau);
      rx[column] = gradient[slot]! + gradient[slot + 1]!;
    }
  }
  for (let row: number = 0; row < m; row++) {
    const negB: number = -dataB[row]!;
    const slot: number = 2 * row;
    if (tauSmall && Math.abs(negB) <= SAFE_OPERAND_BOUND) {
      const prod: number = negB * tau;
      const splitB: number = SPLIT_FACTOR * negB;
      const bHigh: number = splitB - (splitB - negB);
      const bLow: number = negB - bHigh;
      const err: number =
        bLow * tauLow -
        (prod - bHigh * tauHigh - bLow * tauHigh - bHigh * tauLow);
      const cHigh: number = constraints[slot]!;
      const next: number = cHigh + prod;
      const virt: number = next - cHigh;
      const sumErr: number = cHigh - (next - virt) + (prod - virt);
      const nextLow: number = constraints[slot + 1]! + (sumErr + err);
      constraints[slot] = next;
      constraints[slot + 1] = nextLow;
      rz[row] = next + nextLow;
    } else {
      addCompensatedProduct(constraints, row, negB, tau);
      rz[row] = constraints[slot]! + constraints[slot + 1]!;
    }
  }

  // Keep low parts through cancellation, not merely through each isolated dot product.
  metrics.fill(0);
  for (let part: number = 0; part < 2; part++) {
    const quadratic: number = dots[6 + part]! / tau / tau / 2;
    addCompensatedProduct(metrics, 0, dots[part]! / tau, 1);
    addCompensatedProduct(metrics, 0, quadratic, 1);
    addCompensatedProduct(metrics, 1, -dots[2 + part]! / tau, 1);
    addCompensatedProduct(metrics, 1, -quadratic, 1);
    addCompensatedProduct(metrics, 2, dots[part]!, 1);
    addCompensatedProduct(metrics, 2, dots[2 + part]!, 1);
    addCompensatedProduct(metrics, 2, dots[6 + part]! / tau, 1);
  }
  addCompensatedProduct(metrics, 2, state.kappa, 1);
  for (let part: number = 0; part < 2; part++) {
    addCompensatedProduct(metrics, 3, metrics[part]!, 1);
    addCompensatedProduct(metrics, 3, -metrics[2 + part]!, 1);
  }
  const objective: number = (metrics[0]! + metrics[1]!) / data.c;
  const dualObjective: number = (metrics[2]! + metrics[3]!) / data.c;
  const gap: number = Math.abs(metrics[6]! + metrics[7]!) / data.c;
  const rt: number = metrics[4]! + metrics[5]!;
  const qx: number = dots[0]! + dots[1]!;
  const bz: number = dots[2]! + dots[3]!;
  const sz: number = dots[4]! + dots[5]!;
  const xpx: number = dots[6]! + dots[7]!;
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
