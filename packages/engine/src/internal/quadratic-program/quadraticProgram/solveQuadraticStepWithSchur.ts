import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { addCompensatedProduct } from "../addCompensatedProduct";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";

const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;
const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);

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
  const n: number = data.n;
  const m: number = data.m;
  const equalities: number = data.equalities;
  const contraction: number = 1 - sigma;
  const negContraction: number = -contraction;
  const negContractionSmall: boolean =
    Math.abs(negContraction) <= SAFE_OPERAND_BOUND;
  const splitNegC: number = SPLIT_FACTOR * negContraction;
  const negCHigh: number = splitNegC - (splitNegC - negContraction);
  const negCLow: number = negContraction - negCHigh;

  const rx: Float64Array = reading.rx;
  const rz: Float64Array = reading.rz;
  const stateS: Float64Array = state.s;
  const stateZ: Float64Array = state.z;
  for (let column: number = 0; column < n; column++)
    rhs[column] = contraction * rx[column]!;

  if (affine === undefined) {
    for (let row: number = 0; row < equalities; row++) {
      const off: number = offset[row]!;
      const rzr: number = rz[row]!;
      if (negContractionSmall && Math.abs(rzr) <= SAFE_OPERAND_BOUND) {
        const product: number = negContraction * rzr;
        const splitR: number = SPLIT_FACTOR * rzr;
        const rHigh: number = splitR - (splitR - rzr);
        const rLow: number = rzr - rHigh;
        const productError: number =
          negCLow * rLow -
          (product -
            negCHigh * rHigh -
            negCLow * rHigh -
            negCHigh * rLow);
        const s: number = off + product;
        const v: number = s - off;
        const sumError: number = off - (s - v) + (product - v);
        rhs[n + row] = s + (sumError + productError);
      } else {
        pair[0] = off;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, negContraction, rzr);
        rhs[n + row] = pair[0]! + pair[1]!;
      }
    }
    for (let row: number = equalities; row < m; row++) {
      const off: number = stateS[row]!;
      offset[row] = off;
      const rzr: number = rz[row]!;
      if (negContractionSmall && Math.abs(rzr) <= SAFE_OPERAND_BOUND) {
        const product: number = negContraction * rzr;
        const splitR: number = SPLIT_FACTOR * rzr;
        const rHigh: number = splitR - (splitR - rzr);
        const rLow: number = rzr - rHigh;
        const productError: number =
          negCLow * rLow -
          (product -
            negCHigh * rHigh -
            negCLow * rHigh -
            negCHigh * rLow);
        const s: number = off + product;
        const v: number = s - off;
        const sumError: number = off - (s - v) + (product - v);
        rhs[n + row] = s + (sumError + productError);
      } else {
        pair[0] = off;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, negContraction, rzr);
        rhs[n + row] = pair[0]! + pair[1]!;
      }
    }
  } else {
    const affineS: Float64Array = affine.s;
    const affineZ: Float64Array = affine.z;
    const negSigma: number = -sigma;
    const sigmaMuSmall: boolean =
      Math.abs(negSigma) <= SAFE_OPERAND_BOUND &&
      Math.abs(mu) <= SAFE_OPERAND_BOUND;
    const sigmaMuProd: number = negSigma * mu;
    const splitNegSig: number = SPLIT_FACTOR * negSigma;
    const negSigHigh: number = splitNegSig - (splitNegSig - negSigma);
    const negSigLow: number = negSigma - negSigHigh;
    const splitMu: number = SPLIT_FACTOR * mu;
    const muHigh: number = splitMu - (splitMu - mu);
    const muLow: number = mu - muHigh;
    const sigmaMuErr: number =
      negSigLow * muLow -
      (sigmaMuProd -
        negSigHigh * muHigh -
        negSigLow * muHigh -
        negSigHigh * muLow);

    for (let row: number = 0; row < equalities; row++) {
      const off: number = offset[row]!;
      const rzr: number = rz[row]!;
      if (negContractionSmall && Math.abs(rzr) <= SAFE_OPERAND_BOUND) {
        const product: number = negContraction * rzr;
        const splitR: number = SPLIT_FACTOR * rzr;
        const rHigh: number = splitR - (splitR - rzr);
        const rLow: number = rzr - rHigh;
        const productError: number =
          negCLow * rLow -
          (product -
            negCHigh * rHigh -
            negCLow * rHigh -
            negCHigh * rLow);
        const s: number = off + product;
        const v: number = s - off;
        const sumError: number = off - (s - v) + (product - v);
        rhs[n + row] = s + (sumError + productError);
      } else {
        pair[0] = off;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, negContraction, rzr);
        rhs[n + row] = pair[0]! + pair[1]!;
      }
    }
    for (let row: number = equalities; row < m; row++) {
      const sr: number = stateS[row]!;
      const zr: number = stateZ[row]!;
      const das: number = damping * affineS[row]!;
      const az: number = affineZ[row]!;
      let off: number;
      if (
        sigmaMuSmall &&
        Math.abs(sr) <= SAFE_OPERAND_BOUND &&
        Math.abs(zr) <= SAFE_OPERAND_BOUND &&
        Math.abs(das) <= SAFE_OPERAND_BOUND &&
        Math.abs(az) <= SAFE_OPERAND_BOUND
      ) {
        // 1) sr * zr into (0, 0)
        const p1: number = sr * zr;
        const spS: number = SPLIT_FACTOR * sr;
        const sH: number = spS - (spS - sr);
        const sL: number = sr - sH;
        const spZ: number = SPLIT_FACTOR * zr;
        const zH: number = spZ - (spZ - zr);
        const zL: number = zr - zH;
        const e1: number =
          sL * zL - (p1 - sH * zH - sL * zH - sH * zL);
        let pHigh: number = 0 + p1;
        const v1: number = pHigh - 0;
        let pLow: number = 0 - (pHigh - v1) + (p1 - v1) + e1;

        // 2) das * az
        const p2: number = das * az;
        const spDas: number = SPLIT_FACTOR * das;
        const dH: number = spDas - (spDas - das);
        const dL: number = das - dH;
        const spAz: number = SPLIT_FACTOR * az;
        const aH: number = spAz - (spAz - az);
        const aL: number = az - aH;
        const e2: number =
          dL * aL - (p2 - dH * aH - dL * aH - dH * aL);
        const s2: number = pHigh + p2;
        const v2: number = s2 - pHigh;
        const se2: number = pHigh - (s2 - v2) + (p2 - v2);
        pHigh = s2;
        pLow += se2 + e2;

        // 3) -sigma * mu
        const s3: number = pHigh + sigmaMuProd;
        const v3: number = s3 - pHigh;
        const se3: number = pHigh - (s3 - v3) + (sigmaMuProd - v3);
        pHigh = s3;
        pLow += se3 + sigmaMuErr;

        off = (pHigh + pLow) / zr;
      } else {
        pair[0] = 0;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, sr, zr);
        addCompensatedProduct(pair, 0, das, az);
        addCompensatedProduct(pair, 0, negSigma, mu);
        off = (pair[0]! + pair[1]!) / zr;
      }
      offset[row] = off;
      const rzr: number = rz[row]!;
      if (negContractionSmall && Math.abs(rzr) <= SAFE_OPERAND_BOUND) {
        const product: number = negContraction * rzr;
        const splitR: number = SPLIT_FACTOR * rzr;
        const rHigh: number = splitR - (splitR - rzr);
        const rLow: number = rzr - rHigh;
        const productError: number =
          negCLow * rLow -
          (product -
            negCHigh * rHigh -
            negCLow * rHigh -
            negCHigh * rLow);
        const s: number = off + product;
        const v: number = s - off;
        const sumError: number = off - (s - v) + (product - v);
        rhs[n + row] = s + (sumError + productError);
      } else {
        pair[0] = off;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, negContraction, rzr);
        rhs[n + row] = pair[0]! + pair[1]!;
      }
    }
  }

  const variable: Float64Array | undefined = solve(rhs);
  if (variable === undefined) return undefined;
  pair[0] = 0;
  pair[1] = 0;
  addCompensatedProduct(pair, 0, state.tau, state.kappa);
  addCompensatedProduct(pair, 0, -sigma, mu);
  if (affine !== undefined)
    addCompensatedProduct(pair, 0, damping * affine.tau, affine.kappa);
  const rk: number = pair[0]! + pair[1]!;
  const { normalizedHessian, denominator } = prepareSchur();

  sum[0] = 0;
  sum[1] = 0;
  addCompensatedProduct(sum, 0, contraction, reading.rt);
  addCompensatedProduct(sum, 0, -rk / state.tau, 1);
  let numHigh: number = sum[0]!;
  let numLow: number = sum[1]!;
  const dataQ: Float64Array = data.q;
  const dataB: Float64Array = data.b;
  for (let column: number = 0; column < n; column++) {
    const vCol: number = variable[column]!;
    const qCol: number = dataQ[column]!;
    const h2Col: number = 2 * normalizedHessian[column]!;
    if (
      Math.abs(vCol) <= SAFE_OPERAND_BOUND &&
      Math.abs(qCol) <= SAFE_OPERAND_BOUND &&
      Math.abs(h2Col) <= SAFE_OPERAND_BOUND
    ) {
      const splitV: number = SPLIT_FACTOR * vCol;
      const vHigh: number = splitV - (splitV - vCol);
      const vLow: number = vCol - vHigh;

      const p1: number = qCol * vCol;
      const splitQ: number = SPLIT_FACTOR * qCol;
      const qHigh: number = splitQ - (splitQ - qCol);
      const qLow: number = qCol - qHigh;
      const e1: number =
        qLow * vLow - (p1 - qHigh * vHigh - qLow * vHigh - qHigh * vLow);
      const s1: number = numHigh + p1;
      const vi1: number = s1 - numHigh;
      const se1: number = numHigh - (s1 - vi1) + (p1 - vi1);
      numHigh = s1;
      numLow += se1 + e1;

      const p2: number = h2Col * vCol;
      const splitH: number = SPLIT_FACTOR * h2Col;
      const hHigh: number = splitH - (splitH - h2Col);
      const hLow: number = h2Col - hHigh;
      const e2: number =
        hLow * vLow - (p2 - hHigh * vHigh - hLow * vHigh - hHigh * vLow);
      const s2: number = numHigh + p2;
      const vi2: number = s2 - numHigh;
      const se2: number = numHigh - (s2 - vi2) + (p2 - vi2);
      numHigh = s2;
      numLow += se2 + e2;
    } else {
      sum[0] = numHigh;
      sum[1] = numLow;
      addCompensatedProduct(sum, 0, qCol, vCol);
      addCompensatedProduct(sum, 0, h2Col, vCol);
      numHigh = sum[0]!;
      numLow = sum[1]!;
    }
  }
  for (let row: number = 0; row < m; row++) {
    const bRow: number = dataB[row]!;
    const vRow: number = variable[n + row]!;
    if (
      Math.abs(bRow) <= SAFE_OPERAND_BOUND &&
      Math.abs(vRow) <= SAFE_OPERAND_BOUND
    ) {
      const prod: number = bRow * vRow;
      const splitB: number = SPLIT_FACTOR * bRow;
      const bHigh: number = splitB - (splitB - bRow);
      const bLow: number = bRow - bHigh;
      const splitV: number = SPLIT_FACTOR * vRow;
      const vHigh: number = splitV - (splitV - vRow);
      const vLow: number = vRow - vHigh;
      const err: number =
        bLow * vLow - (prod - bHigh * vHigh - bLow * vHigh - bHigh * vLow);
      const next: number = numHigh + prod;
      const virt: number = next - numHigh;
      const sumErr: number = numHigh - (next - virt) + (prod - virt);
      numHigh = next;
      numLow += sumErr + err;
    } else {
      sum[0] = numHigh;
      sum[1] = numLow;
      addCompensatedProduct(sum, 0, bRow, vRow);
      numHigh = sum[0]!;
      numLow = sum[1]!;
    }
  }
  const tau: number = (numHigh + numLow) / denominator;
  pair[0] = rk;
  pair[1] = 0;
  addCompensatedProduct(pair, 0, state.kappa, tau);
  const kappa: number = -(pair[0]! + pair[1]!) / state.tau;

  // All affine components have now been read into the combined RHS.
  const { x, z, s }: IAutoMovieQuadraticState = direction;
  const tauSmall: boolean = Math.abs(tau) <= SAFE_OPERAND_BOUND;
  const splitTau: number = SPLIT_FACTOR * tau;
  const tauHigh: number = splitTau - (splitTau - tau);
  const tauLow: number = tau - tauHigh;
  for (let column: number = 0; column < n; column++) {
    const vCol: number = variable[column]!;
    const cCol: number = constant[column]!;
    if (tauSmall && Math.abs(cCol) <= SAFE_OPERAND_BOUND) {
      const prod: number = tau * cCol;
      const splitC: number = SPLIT_FACTOR * cCol;
      const cHigh: number = splitC - (splitC - cCol);
      const cLow: number = cCol - cHigh;
      const err: number =
        tauLow * cLow -
        (prod - tauHigh * cHigh - tauLow * cHigh - tauHigh * cLow);
      const next: number = vCol + prod;
      const virt: number = next - vCol;
      const sumErr: number = vCol - (next - virt) + (prod - virt);
      x[column] = next + (sumErr + err);
    } else {
      pair[0] = vCol;
      pair[1] = 0;
      addCompensatedProduct(pair, 0, tau, cCol);
      x[column] = pair[0]! + pair[1]!;
    }
  }
  for (let row: number = 0; row < m; row++) {
    const vRow: number = variable[n + row]!;
    const cRow: number = constant[n + row]!;
    let zRow: number;
    if (tauSmall && Math.abs(cRow) <= SAFE_OPERAND_BOUND) {
      const prod: number = tau * cRow;
      const splitC: number = SPLIT_FACTOR * cRow;
      const cHigh: number = splitC - (splitC - cRow);
      const cLow: number = cRow - cHigh;
      const err: number =
        tauLow * cLow -
        (prod - tauHigh * cHigh - tauLow * cHigh - tauHigh * cLow);
      const next: number = vRow + prod;
      const virt: number = next - vRow;
      const sumErr: number = vRow - (next - virt) + (prod - virt);
      zRow = next + (sumErr + err);
    } else {
      pair[0] = vRow;
      pair[1] = 0;
      addCompensatedProduct(pair, 0, tau, cRow);
      zRow = pair[0]! + pair[1]!;
    }
    z[row] = zRow;
    if (row >= equalities) {
      const negOff: number = -offset[row]!;
      const ratio: number = -stateS[row]! / stateZ[row]!;
      if (
        Math.abs(ratio) <= SAFE_OPERAND_BOUND &&
        Math.abs(zRow) <= SAFE_OPERAND_BOUND
      ) {
        const prod: number = ratio * zRow;
        const splitA: number = SPLIT_FACTOR * ratio;
        const aHigh: number = splitA - (splitA - ratio);
        const aLow: number = ratio - aHigh;
        const splitB: number = SPLIT_FACTOR * zRow;
        const bHigh: number = splitB - (splitB - zRow);
        const bLow: number = zRow - bHigh;
        const err: number =
          aLow * bLow -
          (prod - aHigh * bHigh - aLow * bHigh - aHigh * bLow);
        const next: number = negOff + prod;
        const virt: number = next - negOff;
        const sumErr: number = negOff - (next - virt) + (prod - virt);
        s[row] = next + (sumErr + err);
      } else {
        pair[0] = negOff;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, ratio, zRow);
        s[row] = pair[0]! + pair[1]!;
      }
    }
  }

  direction.tau = tau;
  direction.kappa = kappa;
  return direction;
}
