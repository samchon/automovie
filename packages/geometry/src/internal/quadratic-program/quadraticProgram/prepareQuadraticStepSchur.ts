
import { powBinary64 } from "../../binary64/binary64Operations";
import { addCompensatedProduct } from "../addCompensatedProduct";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";

const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;
const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);

/** Prepare the common terms of the affine and combined Newton directions. */
export function prepareQuadraticStepSchur(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  constant: Float64Array,
  px: Float64Array | undefined,
  { normalizedHessian, sum }: IQuadraticStepWorkspace,
  into?: IQuadraticStepSchur,
): IQuadraticStepSchur {
  const n: number = data.n;
  const m: number = data.m;
  const tau: number = state.tau;
  const ratio: number = state.kappa / tau;
  let sumHigh: number = 0;
  let sumLow: number = 0;
  if (Math.abs(ratio) <= SAFE_OPERAND_BOUND) {
    sumHigh = 0 + ratio;
  } else {
    sum[0] = 0;
    sum[1] = 0;
    addCompensatedProduct(sum, 0, ratio, 1);
    sumHigh = sum[0]!;
    sumLow = sum[1]!;
  }
  const stateX: Float64Array = state.x;
  const dataP: Float64Array = data.p;
  const dataQ: Float64Array = data.q;
  const dataB: Float64Array = data.b;
  for (let column: number = 0; column < n; column++) {
    const xi: number = stateX[column]! / tau;
    const ci: number = constant[column]!;
    const pxi: number = px !== undefined
      ? px[column]! / tau
      : dataP[column]! * xi;
    normalizedHessian[column] = pxi;
    const negQ: number = -dataQ[column]!;
    const neg2Pxi: number = -2 * pxi;
    if (
      Math.abs(ci) <= SAFE_OPERAND_BOUND &&
      Math.abs(xi) <= SAFE_OPERAND_BOUND &&
      Math.abs(pxi) <= SAFE_OPERAND_BOUND &&
      Math.abs(negQ) <= SAFE_OPERAND_BOUND &&
      Math.abs(neg2Pxi) <= SAFE_OPERAND_BOUND
    ) {
      const splitCi: number = SPLIT_FACTOR * ci;
      const ciHigh: number = splitCi - (splitCi - ci);
      const ciLow: number = ci - ciHigh;

      // 1) -q[col] * ci
      const p1: number = negQ * ci;
      const splitQ: number = SPLIT_FACTOR * negQ;
      const qHigh: number = splitQ - (splitQ - negQ);
      const qLow: number = negQ - qHigh;
      const e1: number =
        qLow * ciLow -
        (p1 - qHigh * ciHigh - qLow * ciHigh - qHigh * ciLow);
      const s1: number = sumHigh + p1;
      const v1: number = s1 - sumHigh;
      sumLow += sumHigh - (s1 - v1) + (p1 - v1) + e1;
      sumHigh = s1;

      // 2) pxi * xi
      const p2: number = pxi * xi;
      const splitPxi: number = SPLIT_FACTOR * pxi;
      const pxiHigh: number = splitPxi - (splitPxi - pxi);
      const pxiLow: number = pxi - pxiHigh;
      const splitXi: number = SPLIT_FACTOR * xi;
      const xiHigh: number = splitXi - (splitXi - xi);
      const xiLow: number = xi - xiHigh;
      const e2: number =
        pxiLow * xiLow -
        (p2 - pxiHigh * xiHigh - pxiLow * xiHigh - pxiHigh * xiLow);
      const s2: number = sumHigh + p2;
      const v2: number = s2 - sumHigh;
      sumLow += sumHigh - (s2 - v2) + (p2 - v2) + e2;
      sumHigh = s2;

      // 3) (-2 * pxi) * ci
      const p3: number = neg2Pxi * ci;
      const split2Pxi: number = SPLIT_FACTOR * neg2Pxi;
      const p2High: number = split2Pxi - (split2Pxi - neg2Pxi);
      const p2Low: number = neg2Pxi - p2High;
      const e3: number =
        p2Low * ciLow -
        (p3 - p2High * ciHigh - p2Low * ciHigh - p2High * ciLow);
      const s3: number = sumHigh + p3;
      const v3: number = s3 - sumHigh;
      sumLow += sumHigh - (s3 - v3) + (p3 - v3) + e3;
      sumHigh = s3;
    } else {
      sum[0] = sumHigh;
      sum[1] = sumLow;
      addCompensatedProduct(sum, 0, negQ, ci);
      addCompensatedProduct(sum, 0, pxi, xi);
      addCompensatedProduct(sum, 0, neg2Pxi, ci);
      sumHigh = sum[0]!;
      sumLow = sum[1]!;
    }
  }
  for (let row: number = 0; row < m; row++) {
    const left: number = -dataB[row]!;
    const right: number = constant[n + row]!;
    if (
      Math.abs(left) <= SAFE_OPERAND_BOUND &&
      Math.abs(right) <= SAFE_OPERAND_BOUND
    ) {
      const product: number = left * right;
      const splitLeft: number = SPLIT_FACTOR * left;
      const splitRight: number = SPLIT_FACTOR * right;
      const leftHigh: number = splitLeft - (splitLeft - left);
      const rightHigh: number = splitRight - (splitRight - right);
      const leftLow: number = left - leftHigh;
      const rightLow: number = right - rightHigh;
      const productError: number =
        leftLow * rightLow -
        (product -
          leftHigh * rightHigh -
          leftLow * rightHigh -
          leftHigh * rightLow);
      const next: number = sumHigh + product;
      const virtual: number = next - sumHigh;
      const sumError: number =
        sumHigh - (next - virtual) + (product - virtual);
      sumHigh = next;
      sumLow += sumError + productError;
    } else {
      sum[0] = sumHigh;
      sum[1] = sumLow;
      addCompensatedProduct(sum, 0, left, right);
      sumHigh = sum[0]!;
      sumLow = sum[1]!;
    }
  }
  const denominator: number = sumHigh + sumLow;
  if (into !== undefined) {
    into.normalizedHessian = normalizedHessian;
    into.denominator = denominator;
    return into;
  }
  return { normalizedHessian, denominator };
}
