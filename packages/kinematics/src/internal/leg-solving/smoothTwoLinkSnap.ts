import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Smooth near-extension hinge snap on one or more 2-link chains sharing a 1D root shift axis
 * (such as pelvis height) using banded Gauss–Newton optimization.
 *
 * Grounded end-effectors (`active[t] === 1`, `follow = 0`) stay locked at their exact world
 * targets while the shared root shifts within per-frame budgets `[minShift[t], maxShift[t]]` to
 * minimize squared 2nd and 3rd finite differences of the exact law-of-cosines flexion angles.
 *
 * Near full extension ($\theta \to 0$), the analytical Jacobian $\partial \theta / \partial s$
 * is regularized by clamping $\sin\theta \ge 0.05$ to avoid singular steps, while every accepted
 * iterate is checked against the exact nonlinear objective and strict reach feasibility.
 *
 * Because 2nd and 3rd differences couple at most 4 consecutive frames, the Gauss–Newton normal
 * matrix is symmetric positive-definite and banded with half-bandwidth 3, factored in $O(T)$
 * per iteration via exact banded Cholesky factorization.
 */
export function smoothTwoLinkSnap(
  props: smoothTwoLinkSnap.IProps,
): smoothTwoLinkSnap.IResult {
  const {
    chains,
    axis,
    minShift,
    maxShift,
    accelerationWeight = 1,
    jerkWeight = 0.25,
    shiftWeight = 10,
    maxIterations = 12,
    relativeTolerance = 1e-4,
    shiftTolerance = 1e-5,
  } = props;

  const frameCount: number = minShift.length;
  const shifts: Float64Array = new Float64Array(frameCount);
  if (frameCount === 0 || chains.length === 0) {
    return {
      shifts,
      angles: chains.map(() => new Float64Array(frameCount)),
      initialObjective: 0,
      finalObjective: 0,
      iterations: 0,
      bandOperations: 0,
      peakAccelerationBefore: 0,
      peakAccelerationAfter: 0,
      peakJerkBefore: 0,
      peakJerkAfter: 0,
    };
  }

  // Normalize shift axis once.
  const axisLen: number = Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
  const ux: number = axisLen > 0 ? axis.x / axisLen : 0;
  const uy: number = axisLen > 0 ? axis.y / axisLen : 1;
  const uz: number = axisLen > 0 ? axis.z / axisLen : 0;

  // Precompute per-chain scalar projections p^2 = |target - root|^2 and pu = (target - root) . u,
  // plus reach limits and initial squared distances.
  const chainCount: number = chains.length;
  const precomputed: IChainCache[] = chains.map((chain) => {
    const l1: number = chain.upperLength;
    const l2: number = chain.lowerLength;
    const l1SqPlusL2Sq: number = l1 * l1 + l2 * l2;
    const twoL1L2: number = 2 * l1 * l2;
    const maxReachSq: number = (l1 + l2) * (l1 + l2);
    const minReachSq: number = (l1 - l2) * (l1 - l2);
    const p2: Float64Array = new Float64Array(frameCount);
    const pu: Float64Array = new Float64Array(frameCount);
    const maxAllowedSq: Float64Array = new Float64Array(frameCount);
    const minAllowedSq: Float64Array = new Float64Array(frameCount);
    for (let t: number = 0; t < frameCount; ++t) {
      const root: IAutoMovieVector3 = chain.roots[t]!;
      const target: IAutoMovieVector3 = chain.targets[t]!;
      const dx: number = target.x - root.x;
      const dy: number = target.y - root.y;
      const dz: number = target.z - root.z;
      const d2: number = dx * dx + dy * dy + dz * dz;
      p2[t] = d2;
      pu[t] = dx * ux + dy * uy + dz * uz;
      maxAllowedSq[t] = d2 > maxReachSq ? d2 : maxReachSq;
      minAllowedSq[t] = d2 < minReachSq ? d2 : minReachSq;
    }
    return {
      l1SqPlusL2Sq,
      twoL1L2,
      invL1L2: 1 / (l1 * l2),
      p2,
      pu,
      maxAllowedSq,
      minAllowedSq,
      active: chain.active,
    };
  });

  // Identify locked frames where minShift[t] >= maxShift[t] (e.g., clamped endpoints).
  const locked: Uint8Array = new Uint8Array(frameCount);
  let hasFreeFrame: boolean = false;
  for (let t: number = 0; t < frameCount; ++t) {
    if (maxShift[t]! - minShift[t]! <= 0) {
      locked[t] = 1;
      shifts[t] = minShift[t]!;
    } else {
      shifts[t] = Math.min(maxShift[t]!, Math.max(minShift[t]!, 0));
      hasFreeFrame = true;
    }
  }

  const angles: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const trialAngles: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const jac: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const trialShifts: Float64Array = new Float64Array(frameCount);

  const evaluate = (
    s: Float64Array,
    outAngles: Float64Array[],
    outJac: Float64Array[] | null,
    checkReach: boolean,
  ): { readonly feasible: boolean; readonly objective: number; readonly peakAcc: number; readonly peakJerk: number } => {
    for (let c: number = 0; c < chainCount; ++c) {
      const cache: IChainCache = precomputed[c]!;
      const ang: Float64Array = outAngles[c]!;
      const jOut: Float64Array | null = outJac === null ? null : outJac[c]!;
      for (let t: number = 0; t < frameCount; ++t) {
        const st: number = s[t]!;
        const pu: number = cache.pu[t]!;
        const d2: number = cache.p2[t]! - 2 * st * pu + st * st;
        if (checkReach && cache.active[t] !== 0) {
          if (d2 > cache.maxAllowedSq[t]! + REACH_EPS || d2 < cache.minAllowedSq[t]! - REACH_EPS) {
            return { feasible: false, objective: Infinity, peakAcc: Infinity, peakJerk: Infinity };
          }
        }
        const rawCos: number = (d2 - cache.l1SqPlusL2Sq) / cache.twoL1L2;
        const clampedCos: number = rawCos > 1 ? 1 : rawCos < -1 ? -1 : rawCos;
        ang[t] = AutoMovieGeometryMath.acos(clampedCos);
        if (jOut !== null) {
          const sinSq: number = 1 - clampedCos * clampedCos;
          const sinVal: number = sinSq > 0 ? Math.sqrt(sinSq) : 0;
          const safeSin: number = sinVal > SIN_FLOOR ? sinVal : SIN_FLOOR;
          jOut[t] = ((pu - st) * cache.invL1L2) / safeSin;
        }
      }
    }

    let obj: number = 0;
    let peakAcc: number = 0;
    let peakJerk: number = 0;
    for (let t: number = 0; t < frameCount; ++t) {
      const st: number = s[t]!;
      obj += shiftWeight * st * st;
    }
    for (let c: number = 0; c < chainCount; ++c) {
      const active: Uint8Array = precomputed[c]!.active;
      const ang: Float64Array = outAngles[c]!;
      if (accelerationWeight > 0) {
        for (let t: number = 1; t < frameCount - 1; ++t) {
          if (active[t - 1] === 0 || active[t] === 0 || active[t + 1] === 0) continue;
          const r2: number = ang[t - 1]! - 2 * ang[t]! + ang[t + 1]!;
          const absR2: number = r2 < 0 ? -r2 : r2;
          if (absR2 > peakAcc) peakAcc = absR2;
          obj += accelerationWeight * r2 * r2;
        }
      }
      if (jerkWeight > 0) {
        for (let t: number = 0; t < frameCount - 3; ++t) {
          if (active[t] === 0 || active[t + 1] === 0 || active[t + 2] === 0 || active[t + 3] === 0) continue;
          const r3: number = -ang[t]! + 3 * ang[t + 1]! - 3 * ang[t + 2]! + ang[t + 3]!;
          const absR3: number = r3 < 0 ? -r3 : r3;
          if (absR3 > peakJerk) peakJerk = absR3;
          obj += jerkWeight * r3 * r3;
        }
      }
    }
    return { feasible: true, objective: obj, peakAcc, peakJerk };
  };

  let current = evaluate(shifts, angles, jac, false);
  const initialObjective: number = current.objective;
  const peakAccelerationBefore: number = current.peakAcc;
  const peakJerkBefore: number = current.peakJerk;

  if (!hasFreeFrame || frameCount < 3 || (accelerationWeight <= 0 && jerkWeight <= 0)) {
    return {
      shifts,
      angles,
      initialObjective,
      finalObjective: initialObjective,
      iterations: 0,
      bandOperations: 0,
      peakAccelerationBefore,
      peakAccelerationAfter: peakAccelerationBefore,
      peakJerkBefore,
      peakJerkAfter: peakJerkBefore,
    };
  }

  // Banded lower-triangular storage: half-bandwidth B = 3 (stride = 4).
  // Entry (i, j) with 0 <= i - j <= 3 lives at band[i * 4 + (i - j)].
  const band: Float64Array = new Float64Array(frameCount * BAND_STRIDE);
  const chol: Float64Array = new Float64Array(frameCount * BAND_STRIDE);
  const grad: Float64Array = new Float64Array(frameCount);
  const rhs: Float64Array = new Float64Array(frameCount);
  const delta: Float64Array = new Float64Array(frameCount);

  const accumulateStencil = (
    weight: number,
    indices: readonly number[],
    coeffs: readonly number[],
    jCol: Float64Array,
    residual: number,
  ): void => {
    const count: number = indices.length;
    for (let a: number = 0; a < count; ++a) {
      const i: number = indices[a]!;
      if (locked[i] !== 0) continue;
      const gi: number = coeffs[a]! * jCol[i]!;
      grad[i] = grad[i]! + weight * gi * residual;
      for (let b: number = 0; b <= a; ++b) {
        const j: number = indices[b]!;
        if (locked[j] !== 0) continue;
        const gj: number = coeffs[b]! * jCol[j]!;
        const offset: number = i * BAND_STRIDE + (i - j);
        band[offset] = band[offset]! + weight * gi * gj;
      }
    }
  };

  let lambda: number = 1e-4;
  let iterations: number = 0;
  let bandOperations: number = 0;

  for (let iter: number = 0; iter < maxIterations; ++iter) {
    band.fill(0);
    grad.fill(0);

    // Prior term: sum_t shiftWeight * s_t^2.
    for (let t: number = 0; t < frameCount; ++t) {
      if (locked[t] !== 0) {
        band[t * BAND_STRIDE] = 1;
        grad[t] = 0;
      } else {
        band[t * BAND_STRIDE] = shiftWeight;
        grad[t] = shiftWeight * shifts[t]!;
      }
    }

    // Accumulate 2nd- and 3rd-difference Gauss–Newton terms into the banded matrix.
    for (let c: number = 0; c < chainCount; ++c) {
      const active: Uint8Array = precomputed[c]!.active;
      const ang: Float64Array = angles[c]!;
      const jCol: Float64Array = jac[c]!;
      if (accelerationWeight > 0) {
        for (let t: number = 1; t < frameCount - 1; ++t) {
          if (active[t - 1] === 0 || active[t] === 0 || active[t + 1] === 0) continue;
          const r2: number = ang[t - 1]! - 2 * ang[t]! + ang[t + 1]!;
          accumulateStencil(accelerationWeight, [t - 1, t, t + 1], ACCEL_COEFFS, jCol, r2);
        }
      }
      if (jerkWeight > 0) {
        for (let t: number = 0; t < frameCount - 3; ++t) {
          if (active[t] === 0 || active[t + 1] === 0 || active[t + 2] === 0 || active[t + 3] === 0) continue;
          const r3: number = -ang[t]! + 3 * ang[t + 1]! - 3 * ang[t + 2]! + ang[t + 3]!;
          accumulateStencil(jerkWeight, [t, t + 1, t + 2, t + 3], JERK_COEFFS, jCol, r3);
        }
      }
    }

    // Solve (H + lambda * I) * delta = -grad with Levenberg–Marquardt backtracking.
    let accepted: boolean = false;
    let maxStep: number = 0;
    let nextEval = current;

    for (let lmTry: number = 0; lmTry < 8; ++lmTry) {
      const solved = solveBandedCholesky(band, chol, grad, rhs, delta, locked, lambda, frameCount);
      bandOperations += solved.operations;
      if (!solved.ok) {
        lambda *= 4;
        continue;
      }

      // Backtracking line search verifying strict nonlinear objective decrease and reach feasibility.
      let alpha: number = 1;
      for (let ls: number = 0; ls < 10; ++ls) {
        maxStep = 0;
        for (let t: number = 0; t < frameCount; ++t) {
          if (locked[t] !== 0) {
            trialShifts[t] = shifts[t]!;
          } else {
            const raw: number = shifts[t]! + alpha * delta[t]!;
            const clamped: number = raw < minShift[t]!
              ? minShift[t]!
              : raw > maxShift[t]!
                ? maxShift[t]!
                : raw;
            trialShifts[t] = clamped;
            const diff: number = Math.abs(clamped - shifts[t]!);
            if (diff > maxStep) maxStep = diff;
          }
        }
        if (maxStep <= 0) break;
        const candidate = evaluate(trialShifts, trialAngles, null, true);
        if (candidate.feasible && candidate.objective < current.objective) {
          nextEval = candidate;
          accepted = true;
          break;
        }
        alpha *= 0.5;
      }
      if (accepted) break;
      lambda *= 4;
      if (lambda > MAX_LAMBDA) break;
    }

    if (!accepted) break;

    const prevObjective: number = current.objective;
    shifts.set(trialShifts);
    current = evaluate(shifts, angles, jac, false);
    // Keep exact objective consistent with accepted candidate.
    if (nextEval.objective < current.objective) current = nextEval;
    ++iterations;
    lambda = Math.max(MIN_LAMBDA, lambda * 0.5);

    const relDrop: number = (prevObjective - current.objective) / Math.max(prevObjective, 1e-12);
    if (relDrop <= relativeTolerance || maxStep <= shiftTolerance) break;
  }

  return {
    shifts,
    angles,
    initialObjective,
    finalObjective: current.objective,
    iterations,
    bandOperations,
    peakAccelerationBefore,
    peakAccelerationAfter: current.peakAcc,
    peakJerkBefore,
    peakJerkAfter: current.peakJerk,
  };
}

export namespace smoothTwoLinkSnap {
  /** One 2-link chain coupled to the shared 1D root shift trajectory. */
  export interface IChain {
    /** Length of the proximal link (e.g. thigh or upper arm), in metres (> 0). */
    readonly upperLength: number;

    /** Length of the distal link (e.g. shin or forearm), in metres (> 0). */
    readonly lowerLength: number;

    /** Unshifted proximal joint world positions, one per frame. */
    readonly roots: readonly IAutoMovieVector3[];

    /** Locked distal end-effector world targets, one per frame. */
    readonly targets: readonly IAutoMovieVector3[];

    /** Per-frame active mask (`1` when grounded/locked `follow = 0`, `0` when free/swinging). */
    readonly active: Uint8Array;
  }

  /** Inputs to the 2-link near-extension banded Gauss–Newton smoother. */
  export interface IProps {
    /** One or more 2-link chains sharing the 1D root shift. */
    readonly chains: readonly IChain[];

    /** World direction of the 1D root shift (normalized internally). */
    readonly axis: IAutoMovieVector3;

    /** Minimum allowed shift at each frame, in metres. Equal to `maxShift[t]` locks frame `t`. */
    readonly minShift: Float64Array;

    /** Maximum allowed shift at each frame, in metres. */
    readonly maxShift: Float64Array;

    /** Weight on squared 2nd finite difference of flexion angle (rad²). Defaults to `1`. */
    readonly accelerationWeight?: number;

    /** Weight on squared 3rd finite difference of flexion angle (rad²). Defaults to `0.25`. */
    readonly jerkWeight?: number;

    /** Weight on squared root shift prior (m²). Defaults to `10`. */
    readonly shiftWeight?: number;

    /** Maximum Gauss–Newton iterations. Defaults to `12`. */
    readonly maxIterations?: number;

    /** Relative objective drop below which iteration stops. Defaults to `1e-4`. */
    readonly relativeTolerance?: number;

    /** Maximum shift change (m) below which iteration stops. Defaults to `1e-5`. */
    readonly shiftTolerance?: number;
  }

  /** Solved root shifts, updated exact flexion angles, and deterministic convergence metrics. */
  export interface IResult {
    /** Optimal 1D root shifts along `axis` at each frame, in metres. */
    readonly shifts: Float64Array;

    /** Exact law-of-cosines flexion angles (rad) per chain after applying `shifts`. */
    readonly angles: readonly Float64Array[];

    /** Nonlinear objective before smoothing. */
    readonly initialObjective: number;

    /** Nonlinear objective after smoothing (guaranteed `<= initialObjective`). */
    readonly finalObjective: number;

    /** Accepted Gauss–Newton iterations executed. */
    readonly iterations: number;

    /** Exact count of inner banded Cholesky and triangular-solve operations (linear in frame count). */
    readonly bandOperations: number;

    /** Peak `|Δ²θ|` (rad) across all active frames before smoothing. */
    readonly peakAccelerationBefore: number;

    /** Peak `|Δ²θ|` (rad) across all active frames after smoothing. */
    readonly peakAccelerationAfter: number;

    /** Peak `|Δ³θ|` (rad) across all active frames before smoothing. */
    readonly peakJerkBefore: number;

    /** Peak `|Δ³θ|` (rad) across all active frames after smoothing. */
    readonly peakJerkAfter: number;
  }
}

/** Lower half-bandwidth of 2nd+3rd difference normal equations (`3` subdiagonals + `1` diagonal). */
const BAND_HALF_WIDTH: number = 3;
const BAND_STRIDE: number = BAND_HALF_WIDTH + 1;

/** Minimum `sin(theta)` floor used to regularize the 2-link Jacobian near full extension. */
const SIN_FLOOR: number = 0.05;

/** Numerical tolerance on squared reach comparison (m²). */
const REACH_EPS: number = 1e-12;

/** Bounds on Levenberg–Marquardt diagonal damping. */
const MIN_LAMBDA: number = 1e-6;
const MAX_LAMBDA: number = 1e6;

const ACCEL_COEFFS: readonly number[] = [1, -2, 1];
const JERK_COEFFS: readonly number[] = [-1, 3, -3, 1];

interface IChainCache {
  readonly l1SqPlusL2Sq: number;
  readonly twoL1L2: number;
  readonly invL1L2: number;
  readonly p2: Float64Array;
  readonly pu: Float64Array;
  readonly maxAllowedSq: Float64Array;
  readonly minAllowedSq: Float64Array;
  readonly active: Uint8Array;
}

/**
 * Exact O(T) banded Cholesky factorization and solve of `(H + lambda * I) * delta = -grad`
 * with lower half-bandwidth 3.
 */
function solveBandedCholesky(
  band: Float64Array,
  chol: Float64Array,
  grad: Float64Array,
  rhs: Float64Array,
  delta: Float64Array,
  locked: Uint8Array,
  lambda: number,
  n: number,
): { readonly ok: boolean; readonly operations: number } {
  let ops: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const jStart: number = i > BAND_HALF_WIDTH ? i - BAND_HALF_WIDTH : 0;
    const iBase: number = i * BAND_STRIDE;
    for (let j: number = jStart; j <= i; ++j) {
      const d: number = i - j;
      let sum: number = band[iBase + d]!;
      if (d === 0 && locked[i] === 0) sum += lambda;
      const jBase: number = j * BAND_STRIDE;
      for (let k: number = jStart; k < j; ++k) {
        sum -= chol[iBase + (i - k)]! * chol[jBase + (j - k)]!;
        ++ops;
      }
      if (d === 0) {
        if (sum <= 0) return { ok: false, operations: ops };
        chol[iBase] = Math.sqrt(sum);
      } else {
        chol[iBase + d] = sum / chol[jBase]!;
      }
      ++ops;
    }
  }
  // Forward substitution: L * rhs = -grad.
  for (let i: number = 0; i < n; ++i) {
    const iBase: number = i * BAND_STRIDE;
    let sum: number = -grad[i]!;
    const maxD: number = i < BAND_HALF_WIDTH ? i : BAND_HALF_WIDTH;
    for (let d: number = 1; d <= maxD; ++d) {
      sum -= chol[iBase + d]! * rhs[i - d]!;
      ++ops;
    }
    rhs[i] = sum / chol[iBase]!;
  }
  // Backward substitution: L^T * delta = rhs.
  for (let i: number = n - 1; i >= 0; --i) {
    let sum: number = rhs[i]!;
    const maxD: number = n - 1 - i < BAND_HALF_WIDTH ? n - 1 - i : BAND_HALF_WIDTH;
    for (let d: number = 1; d <= maxD; ++d) {
      sum -= chol[(i + d) * BAND_STRIDE + d]! * delta[i + d]!;
      ++ops;
    }
    delta[i] = sum / chol[i * BAND_STRIDE]!;
  }
  return { ok: true, operations: ops };
}
