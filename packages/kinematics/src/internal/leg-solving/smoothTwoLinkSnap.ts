import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Smooth near-extension hinge snap on one or more 2-link chains sharing a 1D root shift axis
 * (such as pelvis height) using banded Gauss–Newton optimization.
 *
 * Grounded end-effectors (`active[t] === 1`, `follow = 0`) stay locked at their exact world
 * targets while the shared root shifts within per-frame budgets `[minShift[t], maxShift[t]]` to
 * minimize time-weighted squared 2nd and 3rd divided differences of the exact law-of-cosines
 * flexion angles over `seconds` (supporting arbitrary nonuniform knot spacing).
 *
 * Stencils never cross inactive frames, explicit `cuts`, or changes in a chain's `segmentIds`
 * (anchor or contact-side changes). Every active frame is validated against true link reach
 * `[|l1 - l2|, l1 + l2]` before and during optimization; infeasible initial or locked frames
 * are reported in `findings` rather than silently clipped.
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
    seconds,
    cuts,
    accelerationWeight = 1,
    jerkWeight = 0.25,
    shiftWeight = 10,
    maxIterations = 12,
    relativeTolerance = 1e-4,
    shiftTolerance = 1e-5,
  } = props;

  const frameCount: number = minShift.length;
  const shifts: Float64Array = new Float64Array(frameCount);
  const findings: smoothTwoLinkSnap.IFinding[] = [];
  if (frameCount === 0 || chains.length === 0) {
    return emptyResult(chains.length, frameCount, shifts, true, findings);
  }

  // Validate timestamps (default to uniform 0, 1, ..., frameCount - 1 when omitted).
  const times: Float64Array = new Float64Array(frameCount);
  if (seconds !== undefined) {
    if (seconds.length !== frameCount) {
      findings.push({
        kind: "invalid-timestamps",
        chain: -1,
        frame: 0,
        second: 0,
        distance: seconds.length,
        limit: frameCount,
      });
      return emptyResult(chains.length, frameCount, shifts, false, findings);
    }
    for (let t: number = 0; t < frameCount; ++t) {
      const sec: number = seconds[t]!;
      if (!Number.isFinite(sec) || (t > 0 && sec <= times[t - 1]!)) {
        findings.push({
          kind: "invalid-timestamps",
          chain: -1,
          frame: t,
          second: sec,
          distance: t > 0 ? sec - times[t - 1]! : 0,
          limit: 0,
        });
        return emptyResult(chains.length, frameCount, shifts, false, findings);
      }
      times[t] = sec;
    }
  } else {
    for (let t: number = 0; t < frameCount; ++t) times[t] = t;
  }

  // Validate shift bounds and initialize shifts (locked when minShift[t] === maxShift[t]).
  const locked: Uint8Array = new Uint8Array(frameCount);
  let hasFreeFrame: boolean = false;
  for (let t: number = 0; t < frameCount; ++t) {
    const lo: number = minShift[t]!;
    const hi: number = maxShift[t]!;
    if (lo > hi + REACH_EPS) {
      findings.push({
        kind: "invalid-bounds",
        chain: -1,
        frame: t,
        second: times[t]!,
        distance: lo - hi,
        limit: 0,
      });
      return emptyResult(chains.length, frameCount, shifts, false, findings);
    }
    if (hi - lo <= 0) {
      locked[t] = 1;
      shifts[t] = lo;
    } else {
      shifts[t] = Math.min(hi, Math.max(lo, 0));
      hasFreeFrame = true;
    }
  }

  // Normalize shift axis once.
  const axisLen: number = Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
  const ux: number = axisLen > 0 ? axis.x / axisLen : 0;
  const uy: number = axisLen > 0 ? axis.y / axisLen : 1;
  const uz: number = axisLen > 0 ? axis.z / axisLen : 0;

  // Build cut-boundary lookup: cutBefore[t] === 1 means a discontinuity lies between t - 1 and t.
  const cutBefore: Uint8Array = new Uint8Array(frameCount);
  if (cuts !== undefined) {
    for (let i: number = 0; i < cuts.length; ++i) {
      const idx: number = cuts[i]!;
      if (idx > 0 && idx < frameCount) cutBefore[idx] = 1;
    }
  }

  // Precompute per-chain scalar projections and true physical reach limits [|l1 - l2|, l1 + l2].
  const chainCount: number = chains.length;
  const precomputed: IChainCache[] = [];
  for (let c: number = 0; c < chainCount; ++c) {
    const chain: smoothTwoLinkSnap.IChain = chains[c]!;
    const l1: number = chain.upperLength;
    const l2: number = chain.lowerLength;
    if (!(l1 > 0) || !(l2 > 0)) {
      findings.push({
        kind: "invalid-links",
        chain: c,
        frame: 0,
        second: times[0]!,
        distance: Math.min(l1, l2),
        limit: 0,
      });
      return emptyResult(chainCount, frameCount, shifts, false, findings);
    }
    const l1SqPlusL2Sq: number = l1 * l1 + l2 * l2;
    const twoL1L2: number = 2 * l1 * l2;
    const maxReach: number = l1 + l2;
    const minReach: number = Math.abs(l1 - l2);
    const maxReachSq: number = maxReach * maxReach;
    const minReachSq: number = minReach * minReach;
    const p2: Float64Array = new Float64Array(frameCount);
    const pu: Float64Array = new Float64Array(frameCount);
    for (let t: number = 0; t < frameCount; ++t) {
      const root: IAutoMovieVector3 = chain.roots[t]!;
      const target: IAutoMovieVector3 = chain.targets[t]!;
      const dx: number = target.x - root.x;
      const dy: number = target.y - root.y;
      const dz: number = target.z - root.z;
      p2[t] = dx * dx + dy * dy + dz * dz;
      pu[t] = dx * ux + dy * uy + dz * uz;
    }
    precomputed.push({
      l1SqPlusL2Sq,
      twoL1L2,
      invL1L2: 1 / (l1 * l2),
      maxReach,
      minReach,
      maxReachSq,
      minReachSq,
      p2,
      pu,
      active: chain.active,
      segmentIds: chain.segmentIds,
    });
  }

  // Precompute exact nonuniform divided-difference stencils once per frame.
  const accelCount: number = frameCount > 2 ? frameCount - 2 : 0;
  const accelC0: Float64Array = new Float64Array(accelCount);
  const accelC1: Float64Array = new Float64Array(accelCount);
  const accelC2: Float64Array = new Float64Array(accelCount);
  const accelW: Float64Array = new Float64Array(accelCount);
  const accelCrossCut: Uint8Array = new Uint8Array(accelCount);
  for (let k: number = 0; k < accelCount; ++k) {
    const t0: number = times[k]!;
    const t1: number = times[k + 1]!;
    const t2: number = times[k + 2]!;
    const h0: number = t1 - t0;
    const h1: number = t2 - t1;
    const h01: number = t2 - t0;
    accelC0[k] = 2 / (h0 * h01);
    accelC1[k] = -2 / (h0 * h1);
    accelC2[k] = 2 / (h1 * h01);
    accelW[k] = 0.5 * h01;
    if (cutBefore[k + 1] !== 0 || cutBefore[k + 2] !== 0) accelCrossCut[k] = 1;
  }

  const jerkCount: number = frameCount > 3 ? frameCount - 3 : 0;
  const jerkC0: Float64Array = new Float64Array(jerkCount);
  const jerkC1: Float64Array = new Float64Array(jerkCount);
  const jerkC2: Float64Array = new Float64Array(jerkCount);
  const jerkC3: Float64Array = new Float64Array(jerkCount);
  const jerkW: Float64Array = new Float64Array(jerkCount);
  const jerkCrossCut: Uint8Array = new Uint8Array(jerkCount);
  for (let k: number = 0; k < jerkCount; ++k) {
    const t0: number = times[k]!;
    const t1: number = times[k + 1]!;
    const t2: number = times[k + 2]!;
    const t3: number = times[k + 3]!;
    jerkC0[k] = 6 / ((t0 - t1) * (t0 - t2) * (t0 - t3));
    jerkC1[k] = 6 / ((t1 - t0) * (t1 - t2) * (t1 - t3));
    jerkC2[k] = 6 / ((t2 - t0) * (t2 - t1) * (t2 - t3));
    jerkC3[k] = 6 / ((t3 - t0) * (t3 - t1) * (t3 - t2));
    jerkW[k] = (t3 - t0) / 3;
    if (cutBefore[k + 1] !== 0 || cutBefore[k + 2] !== 0 || cutBefore[k + 3] !== 0)
      jerkCrossCut[k] = 1;
  }

  const sameSegment3 = (seg: Int32Array | readonly number[] | undefined, k: number): boolean => {
    if (seg === undefined) return true;
    const s0: number = seg[k]!;
    return seg[k + 1] === s0 && seg[k + 2] === s0;
  };
  const sameSegment4 = (seg: Int32Array | readonly number[] | undefined, k: number): boolean => {
    if (seg === undefined) return true;
    const s0: number = seg[k]!;
    return seg[k + 1] === s0 && seg[k + 2] === s0 && seg[k + 3] === s0;
  };

  const angles: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const trialAngles: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const jac: Float64Array[] = Array.from({ length: chainCount }, () => new Float64Array(frameCount));
  const trialShifts: Float64Array = new Float64Array(frameCount);

  // Validate true physical reach at initial shifts (including locked frames) before iterating.
  for (let c: number = 0; c < chainCount; ++c) {
    const cache: IChainCache = precomputed[c]!;
    for (let t: number = 0; t < frameCount; ++t) {
      if (cache.active[t] === 0) continue;
      const st: number = shifts[t]!;
      const d2: number = cache.p2[t]! - 2 * st * cache.pu[t]! + st * st;
      if (d2 > cache.maxReachSq + REACH_EPS) {
        findings.push({
          kind: "overstretched",
          chain: c,
          frame: t,
          second: times[t]!,
          distance: Math.sqrt(Math.max(0, d2)),
          limit: cache.maxReach,
        });
      } else if (d2 < cache.minReachSq - REACH_EPS) {
        findings.push({
          kind: "understretched",
          chain: c,
          frame: t,
          second: times[t]!,
          distance: Math.sqrt(Math.max(0, d2)),
          limit: cache.minReach,
        });
      }
    }
  }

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
          if (d2 > cache.maxReachSq + REACH_EPS || d2 < cache.minReachSq - REACH_EPS) {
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
      const cache: IChainCache = precomputed[c]!;
      const active: Uint8Array = cache.active;
      const seg: Int32Array | readonly number[] | undefined = cache.segmentIds;
      const ang: Float64Array = outAngles[c]!;
      if (accelerationWeight > 0) {
        for (let k: number = 0; k < accelCount; ++k) {
          if (accelCrossCut[k] !== 0) continue;
          if (active[k] === 0 || active[k + 1] === 0 || active[k + 2] === 0) continue;
          if (!sameSegment3(seg, k)) continue;
          const r2: number = accelC0[k]! * ang[k]! + accelC1[k]! * ang[k + 1]! + accelC2[k]! * ang[k + 2]!;
          const absR2: number = r2 < 0 ? -r2 : r2;
          if (absR2 > peakAcc) peakAcc = absR2;
          obj += accelerationWeight * accelW[k]! * r2 * r2;
        }
      }
      if (jerkWeight > 0) {
        for (let k: number = 0; k < jerkCount; ++k) {
          if (jerkCrossCut[k] !== 0) continue;
          if (active[k] === 0 || active[k + 1] === 0 || active[k + 2] === 0 || active[k + 3] === 0) continue;
          if (!sameSegment4(seg, k)) continue;
          const r3: number =
            jerkC0[k]! * ang[k]! +
            jerkC1[k]! * ang[k + 1]! +
            jerkC2[k]! * ang[k + 2]! +
            jerkC3[k]! * ang[k + 3]!;
          const absR3: number = r3 < 0 ? -r3 : r3;
          if (absR3 > peakJerk) peakJerk = absR3;
          obj += jerkWeight * jerkW[k]! * r3 * r3;
        }
      }
    }
    return { feasible: true, objective: obj, peakAcc, peakJerk };
  };

  let current = evaluate(shifts, angles, jac, false);
  const initialObjective: number = current.objective;
  const peakAccelerationBefore: number = current.peakAcc;
  const peakJerkBefore: number = current.peakJerk;

  if (
    findings.length > 0 ||
    !hasFreeFrame ||
    frameCount < 3 ||
    (accelerationWeight <= 0 && jerkWeight <= 0)
  ) {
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
      feasible: findings.length === 0,
      findings,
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

    // Accumulate 2nd- and 3rd-divided-difference Gauss–Newton terms into the banded matrix.
    for (let c: number = 0; c < chainCount; ++c) {
      const cache: IChainCache = precomputed[c]!;
      const active: Uint8Array = cache.active;
      const seg: Int32Array | readonly number[] | undefined = cache.segmentIds;
      const ang: Float64Array = angles[c]!;
      const jCol: Float64Array = jac[c]!;
      if (accelerationWeight > 0) {
        for (let k: number = 0; k < accelCount; ++k) {
          if (accelCrossCut[k] !== 0) continue;
          if (active[k] === 0 || active[k + 1] === 0 || active[k + 2] === 0) continue;
          if (!sameSegment3(seg, k)) continue;
          const c0: number = accelC0[k]!;
          const c1: number = accelC1[k]!;
          const c2: number = accelC2[k]!;
          const r2: number = c0 * ang[k]! + c1 * ang[k + 1]! + c2 * ang[k + 2]!;
          accumulateStencil(accelerationWeight * accelW[k]!, [k, k + 1, k + 2], [c0, c1, c2], jCol, r2);
        }
      }
      if (jerkWeight > 0) {
        for (let k: number = 0; k < jerkCount; ++k) {
          if (jerkCrossCut[k] !== 0) continue;
          if (active[k] === 0 || active[k + 1] === 0 || active[k + 2] === 0 || active[k + 3] === 0) continue;
          if (!sameSegment4(seg, k)) continue;
          const c0: number = jerkC0[k]!;
          const c1: number = jerkC1[k]!;
          const c2: number = jerkC2[k]!;
          const c3: number = jerkC3[k]!;
          const r3: number = c0 * ang[k]! + c1 * ang[k + 1]! + c2 * ang[k + 2]! + c3 * ang[k + 3]!;
          accumulateStencil(jerkWeight * jerkW[k]!, [k, k + 1, k + 2, k + 3], [c0, c1, c2, c3], jCol, r3);
        }
      }
    }

    // Solve (H + lambda * I) * delta = -grad with Levenberg–Marquardt backtracking.
    let accepted: boolean = false;
    let converged: boolean = false;
    let maxStep: number = 0;
    let nextEval = current;

    for (let lmTry: number = 0; lmTry < 8; ++lmTry) {
      const solved = solveBandedCholesky(band, chol, grad, rhs, delta, locked, lambda, frameCount);
      bandOperations += solved.operations;
      if (!solved.ok) {
        lambda *= 4;
        continue;
      }

      // Backtracking line search verifying strict nonlinear objective decrease and real reach feasibility.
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
        if (lmTry === 0 && ls === 0 && maxStep <= shiftTolerance * 1e-3) {
          converged = true;
          break;
        }
        const candidate = evaluate(trialShifts, trialAngles, null, true);
        if (candidate.feasible && candidate.objective < current.objective) {
          nextEval = candidate;
          accepted = true;
          break;
        }
        alpha *= 0.5;
      }
      if (accepted || converged) break;
      lambda *= 4;
      if (lambda > MAX_LAMBDA) break;
    }

    if (!accepted) break;

    const prevObjective: number = current.objective;
    shifts.set(trialShifts);
    current = evaluate(shifts, angles, jac, false);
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
    feasible: true,
    findings,
  };
}

export namespace smoothTwoLinkSnap {
  /** Finding reported when an input or active initial frame violates physical reach or validity. */
  export interface IFinding {
    readonly kind:
      | "overstretched"
      | "understretched"
      | "invalid-timestamps"
      | "invalid-bounds"
      | "invalid-links";
    readonly chain: number;
    readonly frame: number;
    readonly second: number;
    readonly distance: number;
    readonly limit: number;
  }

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

    /**
     * Optional per-frame contact/anchor segment IDs. Stencils never cross a change in segment ID
     * even when adjacent frames are all active (e.g., anchor or contact-side handoffs).
     */
    readonly segmentIds?: Int32Array | readonly number[];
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

    /**
     * Strictly increasing timestamps in seconds, one per frame. Defaults to uniform indices
     * `0, 1, ..., frameCount - 1`. When provided, 2nd and 3rd divided differences use exact seconds.
     */
    readonly seconds?: Float64Array | readonly number[];

    /** Optional frame indices `k` where a cut separates `k - 1` and `k`. Stencils never cross cuts. */
    readonly cuts?: readonly number[];

    /** Weight on time-weighted squared 2nd divided difference of flexion angle. Defaults to `1`. */
    readonly accelerationWeight?: number;

    /** Weight on time-weighted squared 3rd divided difference of flexion angle. Defaults to `0.25`. */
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

    /** Peak `|θ''|` (rad/s² when `seconds` provided, rad/frame² when uniform) before smoothing. */
    readonly peakAccelerationBefore: number;

    /** Peak `|θ''|` after smoothing. */
    readonly peakAccelerationAfter: number;

    /** Peak `|θ'''|` (rad/s³ when `seconds` provided, rad/frame³ when uniform) before smoothing. */
    readonly peakJerkBefore: number;

    /** Peak `|θ'''|` after smoothing. */
    readonly peakJerkAfter: number;

    /** `true` when all inputs and active initial frames satisfied physical link reach. */
    readonly feasible: boolean;

    /** Structured findings for any invalid input or pre-existing reach violation. */
    readonly findings: readonly IFinding[];
  }
}

/** Lower half-bandwidth of 2nd+3rd difference normal equations (`3` subdiagonals + `1` diagonal). */
const BAND_HALF_WIDTH: number = 3;
const BAND_STRIDE: number = BAND_HALF_WIDTH + 1;

/** Minimum `sin(theta)` floor used to regularize the 2-link Jacobian near full extension. */
export const SIN_FLOOR: number = 0.05;

/** Numerical tolerance on squared reach comparison (m²). */
const REACH_EPS: number = 1e-12;

/** Bounds on Levenberg–Marquardt diagonal damping. */
const MIN_LAMBDA: number = 1e-6;
const MAX_LAMBDA: number = 1e6;

interface IChainCache {
  readonly l1SqPlusL2Sq: number;
  readonly twoL1L2: number;
  readonly invL1L2: number;
  readonly maxReach: number;
  readonly minReach: number;
  readonly maxReachSq: number;
  readonly minReachSq: number;
  readonly p2: Float64Array;
  readonly pu: Float64Array;
  readonly active: Uint8Array;
  readonly segmentIds: Int32Array | readonly number[] | undefined;
}

function emptyResult(
  chainCount: number,
  frameCount: number,
  shifts: Float64Array,
  feasible: boolean,
  findings: readonly smoothTwoLinkSnap.IFinding[],
): smoothTwoLinkSnap.IResult {
  return {
    shifts,
    angles: Array.from({ length: chainCount }, () => new Float64Array(frameCount)),
    initialObjective: 0,
    finalObjective: 0,
    iterations: 0,
    bandOperations: 0,
    peakAccelerationBefore: 0,
    peakAccelerationAfter: 0,
    peakJerkBefore: 0,
    peakJerkAfter: 0,
    feasible,
    findings,
  };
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
