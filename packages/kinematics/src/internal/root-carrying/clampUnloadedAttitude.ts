import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Unloaded borne stance boundary adjacent to a free flight. */
export interface IUnloadedAttitudeEdge {
  readonly second: number;

  /** `-1` for takeoff (left of `second`), `+1` for landing (right of `second`). */
  readonly sign: 1 | -1;

  /** Positive-definite inertia `xx, yy, zz, yz, zx, xy` in root axes (kg m²), or `null`. */
  readonly inertia: Float64Array | null;

  /** Exact analytical quaternion and derivative at `(second, side)` before Hermite fitting. */
  readonly exact?: {
    readonly values: Float64Array;
    readonly rates: Float64Array;
  };
}

/**
 * Maximum angular-acceleration discrepancy (rad/s²) eligible for exact C² boundary-piece clamping.
 * Genuine Hermite approximation residuals of eased C² windups sit near 1e-6..1e-3 rad/s².
 */
const MAX_CLAMP_DIFF: number = 0.05;

/**
 * Enforce exact torque-free Euler angular acceleration `I alpha + omega × (I omega) = 0`
 * on the borne attitude piece bordering each unloaded flight edge.
 *
 * A Hermite cubic fitted to `q(t) = exp(theta(t)/2)` over a windup boundary piece leaves an
 * `O(theta³ / h²)` second-derivative residual at the unloaded edge where contact normal load
 * is zero. Splitting only that single boundary piece at its midpoint into a C² two-piece cubic
 * preserves both endpoint values and rates exactly while matching the exact free-flight
 * quaternion second derivative at the unloaded edge.
 */
export function clampUnloadedAttitude(
  attitude: IAutoMovieStagedCurve,
  edges: readonly IUnloadedAttitudeEdge[],
): IAutoMovieStagedCurve {
  if (edges.length === 0 || attitude.times.length < 2) return attitude;
  const splits = new Map<
    number,
    { readonly mid: number; readonly left: Float64Array; readonly right: Float64Array }
  >();
  const { times, coefficients } = attitude;
  const pieces: number = times.length - 1;
  for (const { second, sign, inertia, exact } of edges) {
    const piece: number = findAdjacentPiece(times, second, sign);
    if (piece < 0 || splits.has(piece)) continue;
    const t0: number = times[piece]!;
    const t1: number = times[piece + 1]!;
    const h: number = t1 - t0;
    const mid: number = t0 + h / 2;
    if (!(t0 < mid && mid < t1)) continue;
    const base: number = 16 * piece;
    const q0Fit = readTuple(coefficients, base, 0, Cubic.cubicValue);
    const dq0Fit = readTuple(coefficients, base, 0, Cubic.cubicRate);
    const q1Fit = readTuple(coefficients, base, h, Cubic.cubicValue);
    const dq1Fit = readTuple(coefficients, base, h, Cubic.cubicRate);
    let q0 = q0Fit;
    let dq0 = dq0Fit;
    let q1 = q1Fit;
    let dq1 = dq1Fit;
    if (exact !== undefined) {
      const ref = sign < 0 ? q1Fit : q0Fit;
      const exQ: readonly [number, number, number, number] = [
        exact.values[0]!,
        exact.values[1]!,
        exact.values[2]!,
        exact.values[3]!,
      ];
      const exDq: readonly [number, number, number, number] = [
        exact.rates[0]!,
        exact.rates[1]!,
        exact.rates[2]!,
        exact.rates[3]!,
      ];
      const hemi: number = dot4(exQ, ref) < 0 ? -1 : 1;
      const alignedQ: readonly [number, number, number, number] = [
        Math.abs(exQ[0]) <= 1e-30 ? 0 : hemi * exQ[0],
        Math.abs(exQ[1]) <= 1e-30 ? 0 : hemi * exQ[1],
        Math.abs(exQ[2]) <= 1e-30 ? 0 : hemi * exQ[2],
        Math.abs(exQ[3]) <= 1e-30 ? 0 : hemi * exQ[3],
      ];
      const alignedDq: readonly [number, number, number, number] = [
        Math.abs(exDq[0]) <= 1e-30 ? 0 : hemi * exDq[0],
        Math.abs(exDq[1]) <= 1e-30 ? 0 : hemi * exDq[1],
        Math.abs(exDq[2]) <= 1e-30 ? 0 : hemi * exDq[2],
        Math.abs(exDq[3]) <= 1e-30 ? 0 : hemi * exDq[3],
      ];
      if (sign < 0) {
        q1 = alignedQ;
        dq1 = alignedDq;
      } else {
        q0 = alignedQ;
        dq0 = alignedDq;
      }
    }
    const edgeQ = sign < 0 ? q1 : q0;
    const edgeDqRaw = sign < 0 ? dq1 : dq0;
    const edgeDd = readTuple(coefficients, base, sign < 0 ? h : 0, Cubic.cubicAcceleration);
    const norm2: number = dot4(edgeQ, edgeQ);
    if (!(norm2 > 0)) continue;
    // Remove sub-1e-12 radial rounding dust from edgeDq so Q.dot(rate, q) === 0 at the unloaded edge.
    const rawDot: number = dot4(edgeDqRaw, edgeQ);
    const dom: number = argmaxAbs4(edgeQ);
    const edgeDq: [number, number, number, number] = [
      edgeDqRaw[0],
      edgeDqRaw[1],
      edgeDqRaw[2],
      edgeDqRaw[3],
    ];
    if (rawDot !== 0 && Math.abs(rawDot) <= 1e-12 * norm2) {
      let otherDot: number = 0;
      for (let c: number = 0; c < 4; ++c)
        if (c !== dom) otherDot += edgeDq[c]! * edgeQ[c]!;
      edgeDq[dom] = -otherDot / edgeQ[dom]!;
    }
    const omega: IAutoMovieVector3 = quatTurn(edgeQ, edgeDq, norm2);
    const radial: number = dot4(edgeDq, edgeQ) / norm2;
    const currentAlpha: IAutoMovieVector3 = V.subtract(
      quatTurn(edgeQ, edgeDd, norm2),
      V.scale(omega, 2 * radial),
    );
    const qNorm: IAutoMovieQuaternion = Q.normalize({
      x: edgeQ[0],
      y: edgeQ[1],
      z: edgeQ[2],
      w: edgeQ[3],
    });
    const gyroWorld: IAutoMovieVector3 =
      inertia !== null && (omega.x !== 0 || omega.y !== 0 || omega.z !== 0)
        ? V.cross(omega, worldInertia(qNorm, omega, inertia))
        : { x: 0, y: 0, z: 0 };
    const hasGyro: boolean =
      gyroWorld.x !== 0 || gyroWorld.y !== 0 || gyroWorld.z !== 0;
    const targetAlpha: IAutoMovieVector3 =
      inertia !== null && hasGyro
        ? V.scale(solveWorldInertia(qNorm, gyroWorld, inertia), -1)
        : { x: 0, y: 0, z: 0 };
    const diff: number = V.distance(currentAlpha, targetAlpha);
    const fitEdgeQ = sign < 0 ? q1Fit : q0Fit;
    const fitEdgeDq = sign < 0 ? dq1Fit : dq0Fit;
    const currentTorqueErr: number =
      inertia !== null && hasGyro
        ? torqueResidual(qNorm, currentAlpha, inertia, gyroWorld)
        : 0;
    const exactMatch: boolean =
      diff === 0 &&
      currentTorqueErr === 0 &&
      rawDot === 0 &&
      dot4(fitEdgeDq, fitEdgeQ) === 0 &&
      fitEdgeQ[0] === edgeQ[0] &&
      fitEdgeQ[1] === edgeQ[1] &&
      fitEdgeQ[2] === edgeQ[2] &&
      fitEdgeQ[3] === edgeQ[3];
    if (exactMatch) continue;
    if (!(diff <= MAX_CLAMP_DIFF)) continue;
    let qdd: [number, number, number, number] = alphaToQdd(
      edgeQ,
      omega,
      radial,
      targetAlpha,
    );
    if (inertia !== null && hasGyro) {
      const refined = refineWorldZeroTorque(
        edgeQ,
        edgeDq,
        dom,
        qNorm,
        norm2,
        inertia,
        targetAlpha,
        qdd,
      );
      edgeDq[0] = refined.edgeDq[0];
      edgeDq[1] = refined.edgeDq[1];
      edgeDq[2] = refined.edgeDq[2];
      edgeDq[3] = refined.edgeDq[3];
      qdd = refined.qdd;
    }
    const left = new Float64Array(16);
    const right = new Float64Array(16);
    const h0: number = mid - t0;
    const h1: number = t1 - mid;
    for (let c: number = 0; c < 4; ++c) {
      if (sign > 0) {
        writeLeftSplit(left, right, 4 * c, h0, h1, q0[c]!, edgeDq[c]!, q1[c]!, dq1[c]!, qdd[c]!);
      } else {
        writeRightSplit(left, right, 4 * c, h0, h1, q0[c]!, dq0[c]!, q1[c]!, edgeDq[c]!, qdd[c]!);
      }
    }
    if (sign < 0 && inertia !== null && hasGyro) {
      const accEnd = readTuple(right, 0, h1, Cubic.cubicAcceleration);
      const miss: readonly [number, number, number, number] = [
        qdd[0] - accEnd[0],
        qdd[1] - accEnd[1],
        qdd[2] - accEnd[2],
        qdd[3] - accEnd[3],
      ];
      if (miss[0] !== 0 || miss[1] !== 0 || miss[2] !== 0 || miss[3] !== 0) {
        for (let c: number = 0; c < 4; ++c) {
          writeRightSplit(
            left,
            right,
            4 * c,
            h0,
            h1,
            q0[c]!,
            dq0[c]!,
            q1[c]!,
            edgeDq[c]!,
            qdd[c]! + miss[c]!,
          );
        }
      }
    }
    if (sign < 0 && Math.abs(rawDot) <= 1e-12 * norm2) {
      // Align right-endpoint evaluated rate on the dominant component so Q.dot(rate, q) === 0 bit-for-bit
      // without touching c2 or c3 (preserving exact 2*c2 + 6*c3*h1 === qdd).
      const qEnd = readTuple(right, 0, h1, Cubic.cubicValue);
      const rEnd = readTuple(right, 0, h1, Cubic.cubicRate);
      const endDot: number = dot4(rEnd, qEnd);
      if (endDot !== 0 && qEnd[dom] !== 0) {
        const shift: number = endDot / qEnd[dom]!;
        right[4 * dom + 1] = right[4 * dom + 1]! - shift;
        right[4 * dom] = right[4 * dom]! + h1 * shift;
      }
    }
    splits.set(piece, { mid, left, right });
  }
  if (splits.size === 0) return attitude;
  const nextPieces: number = pieces + splits.size;
  const nextTimes = new Float64Array(nextPieces + 1);
  const nextCoeffs = new Float64Array(16 * nextPieces);
  let out: number = 0;
  nextTimes[0] = times[0]!;
  for (let p: number = 0; p < pieces; ++p) {
    const split = splits.get(p);
    if (split === undefined) {
      nextCoeffs.set(coefficients.subarray(16 * p, 16 * (p + 1)), 16 * out);
      ++out;
      nextTimes[out] = times[p + 1]!;
    } else {
      nextCoeffs.set(split.left, 16 * out);
      ++out;
      nextTimes[out] = split.mid;
      nextCoeffs.set(split.right, 16 * out);
      ++out;
      nextTimes[out] = times[p + 1]!;
    }
  }
  return {
    ...attitude,
    times: nextTimes,
    coefficients: nextCoeffs,
  };
}

function findAdjacentPiece(
  times: Float64Array,
  second: number,
  sign: 1 | -1,
): number {
  let lo: number = 0;
  let hi: number = times.length - 1;
  while (lo <= hi) {
    const mid: number = (lo + hi) >>> 1;
    const t: number = times[mid]!;
    if (t === second) {
      const piece: number = sign < 0 ? mid - 1 : mid;
      return piece >= 0 && piece + 1 < times.length ? piece : -1;
    }
    if (t < second) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function readTuple(
  coefficients: Float64Array,
  base: number,
  t: number,
  evaluate: typeof Cubic.cubicValue,
): readonly [number, number, number, number] {
  return [
    evaluate(coefficients, base, t),
    evaluate(coefficients, base + 4, t),
    evaluate(coefficients, base + 8, t),
    evaluate(coefficients, base + 12, t),
  ];
}

function dot4(
  a: readonly [number, number, number, number],
  b: readonly [number, number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
}

function argmaxAbs4(a: readonly [number, number, number, number]): number {
  let best: number = 0;
  let bestAbs: number = Math.abs(a[0]);
  for (let c: number = 1; c < 4; ++c) {
    const v: number = Math.abs(a[c]!);
    if (v > bestAbs) {
      bestAbs = v;
      best = c;
    }
  }
  return best;
}

/** Twice the vector part of `d * conjugate(q)` divided by `|q|²`. */
function quatTurn(
  q: readonly [number, number, number, number],
  d: readonly [number, number, number, number],
  norm2: number,
): IAutoMovieVector3 {
  const k: number = 2 / norm2;
  return {
    x: k * (d[0] * q[3] - q[0] * d[3] - (d[1] * q[2] - d[2] * q[1])),
    y: k * (d[1] * q[3] - q[1] * d[3] - (d[2] * q[0] - d[0] * q[2])),
    z: k * (d[2] * q[3] - q[2] * d[3] - (d[0] * q[1] - d[1] * q[0])),
  };
}

const ULP_BUFFER = new ArrayBuffer(8);
const ULP_F64 = new Float64Array(ULP_BUFFER);
const ULP_I64 = new BigInt64Array(ULP_BUFFER);

/** Advance a finite binary64 value by `steps` ULPs (preserving monotonicity across zero). */
function stepUlp(value: number, steps: number): number {
  if (steps === 0 || value === Infinity || value === -Infinity) return value;
  if (value === 0) return steps * Number.MIN_VALUE;
  ULP_F64[0] = value;
  const bits: bigint = ULP_I64[0]!;
  const delta: bigint = BigInt(value > 0 ? steps : -steps);
  ULP_I64[0] = bits + delta;
  return ULP_F64[0]!;
}

/** Quaternion second derivative `1/2 (alpha + 2 r omega, 0) * q` with zero radial term. */
function alphaToQdd(
  edgeQ: readonly [number, number, number, number],
  omega: IAutoMovieVector3,
  radial: number,
  alpha: IAutoMovieVector3,
): [number, number, number, number] {
  const wEff: IAutoMovieVector3 = V.addScaled(alpha, omega, 2 * radial);
  return [
    0.5 * (wEff.x * edgeQ[3] + wEff.y * edgeQ[2] - wEff.z * edgeQ[1]),
    0.5 * (wEff.y * edgeQ[3] + wEff.z * edgeQ[0] - wEff.x * edgeQ[2]),
    0.5 * (wEff.z * edgeQ[3] + wEff.x * edgeQ[1] - wEff.y * edgeQ[0]),
    0.5 * (-wEff.x * edgeQ[0] - wEff.y * edgeQ[1] - wEff.z * edgeQ[2]),
  ];
}

/** Inertia tensor times world vector, matching `weighBody`'s `turnInertia` evaluation order. */
function worldInertia(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  inertia: Float64Array,
): IAutoMovieVector3 {
  const { x, y, z } = Q.rotateVector(Q.inverse(q), v);
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  return Q.rotateVector(q, {
    x: xx * x + xy * y + zx * z,
    y: xy * x + yy * y + yz * z,
    z: zx * x + yz * y + zz * z,
  });
}

/** Solve `worldInertia(q, alpha, inertia) = torque` for world angular acceleration `alpha`. */
function solveWorldInertia(
  q: IAutoMovieQuaternion,
  torque: IAutoMovieVector3,
  inertia: Float64Array,
): IAutoMovieVector3 {
  const { x, y, z } = Q.rotateVector(Q.inverse(q), torque);
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  if (yz === 0 && zx === 0 && xy === 0) {
    return Q.rotateVector(q, { x: x / xx, y: y / yy, z: z / zz });
  }
  const c00: number = yy * zz - yz * yz;
  const c01: number = zx * yz - xy * zz;
  const c02: number = xy * yz - yy * zx;
  const c11: number = xx * zz - zx * zx;
  const c12: number = xy * zx - xx * yz;
  const c22: number = xx * yy - xy * xy;
  const det: number = xx * c00 + xy * c01 + zx * c02;
  if (!(det > 0)) return { x: 0, y: 0, z: 0 };
  const invDet: number = 1 / det;
  return Q.rotateVector(q, {
    x: invDet * (c00 * x + c01 * y + c02 * z),
    y: invDet * (c01 * x + c11 * y + c12 * z),
    z: invDet * (c02 * x + c12 * y + c22 * z),
  });
}

/** L1 world-frame torque residual `|I(alpha) + gyroWorld|_1`. */
function torqueResidual(
  q: IAutoMovieQuaternion,
  alpha: IAutoMovieVector3,
  inertia: Float64Array,
  gyroWorld: IAutoMovieVector3,
): number {
  const t: IAutoMovieVector3 = V.add(worldInertia(q, alpha, inertia), gyroWorld);
  return Math.abs(t.x) + Math.abs(t.y) + Math.abs(t.z);
}

/** Twice the vector part of `d * conjugate(q)` divided by `|q|²` using `Q.multiply` (matching `spinCurve`). */
function spinTurn(
  q: readonly [number, number, number, number],
  d: readonly [number, number, number, number],
  norm2: number,
): IAutoMovieVector3 {
  const { x, y, z } = Q.multiply(
    { x: d[0], y: d[1], z: d[2], w: d[3] },
    { x: -q[0], y: -q[1], z: -q[2], w: q[3] },
  );
  return V.scale({ x, y, z }, 2 / norm2);
}

/**
 * Refine `(edgeDq, qdd)` in the exact world-frame Euler evaluation order so
 * `I(alpha) + omega × I(omega)` vanishes to binary64 zero at the unloaded flight edge.
 *
 * When principal moments are non-powers-of-two, `I(alpha)` alone can step over `-gyro` by 1 ULP;
 * if `±2 ULP` on `qdd` leaves a residual, allow a tiny `<= 3 ULP` (`~1e-16 rad/s`) polish on
 * `edgeDq` (re-orthogonalized onto `edgeQ`) so both `spinCurve` and grouped quaternion turn
 * formulas evaluate to exact `{ x: 0, y: 0, z: 0 }` torque.
 */
function refineWorldZeroTorque(
  edgeQ: readonly [number, number, number, number],
  initialDq: readonly [number, number, number, number],
  dom: number,
  qNorm: IAutoMovieQuaternion,
  norm2: number,
  inertia: Float64Array,
  initialAlpha: IAutoMovieVector3,
  initialQdd: [number, number, number, number],
): {
  readonly edgeDq: readonly [number, number, number, number];
  readonly qdd: [number, number, number, number];
} {
  const solveForDq = (
    dq: readonly [number, number, number, number],
    seedAlpha: IAutoMovieVector3,
    seedQdd: [number, number, number, number] | null,
    ulpRadius: number,
  ): {
    readonly qdd: [number, number, number, number];
    readonly err: number;
  } => {
    const radial: number = dot4(dq, edgeQ) / norm2;
    const omega1: IAutoMovieVector3 = quatTurn(edgeQ, dq, norm2);
    const omega2: IAutoMovieVector3 = spinTurn(edgeQ, dq, norm2);
    const gyro1: IAutoMovieVector3 = V.cross(omega1, worldInertia(qNorm, omega1, inertia));
    const gyro2: IAutoMovieVector3 = V.cross(omega2, worldInertia(qNorm, omega2, inertia));
    const evalErr = (
      cand: readonly [number, number, number, number],
    ): { readonly t: IAutoMovieVector3; readonly err: number } => {
      const acc: readonly [number, number, number, number] = [
        2 * (cand[0] / 2),
        2 * (cand[1] / 2),
        2 * (cand[2] / 2),
        2 * (cand[3] / 2),
      ];
      const a1: IAutoMovieVector3 = V.subtract(
        quatTurn(edgeQ, acc, norm2),
        V.scale(omega1, 2 * radial),
      );
      const t1: IAutoMovieVector3 = V.add(worldInertia(qNorm, a1, inertia), gyro1);
      const e1: number = Math.abs(t1.x) + Math.abs(t1.y) + Math.abs(t1.z);
      const a2: IAutoMovieVector3 = V.addScaled(
        spinTurn(edgeQ, acc, norm2),
        omega2,
        -2 * radial,
      );
      const t2: IAutoMovieVector3 = V.add(worldInertia(qNorm, a2, inertia), gyro2);
      const e2: number = Math.abs(t2.x) + Math.abs(t2.y) + Math.abs(t2.z);
      return { t: t1, err: e1 + e2 };
    };
    let alpha: IAutoMovieVector3 = seedAlpha;
    let bestQdd: [number, number, number, number] =
      seedQdd !== null ? [...seedQdd] : alphaToQdd(edgeQ, omega1, radial, alpha);
    let best = evalErr(bestQdd);
    for (let iter: number = 0; iter < 4 && best.err > 0; ++iter) {
      alpha = V.subtract(alpha, solveWorldInertia(qNorm, best.t, inertia));
      const cand: [number, number, number, number] = alphaToQdd(
        edgeQ,
        omega1,
        radial,
        alpha,
      );
      const next = evalErr(cand);
      if (next.err < best.err) {
        bestQdd = cand;
        best = next;
      } else {
        break;
      }
    }
    if (best.err === 0 || ulpRadius === 0) return { qdd: bestQdd, err: best.err };
    const base0: number = bestQdd[0];
    const base1: number = bestQdd[1];
    const base2: number = bestQdd[2];
    const base3: number = bestQdd[3];
    const cand: [number, number, number, number] = [base0, base1, base2, base3];
    for (let d0: number = -ulpRadius; d0 <= ulpRadius && best.err > 0; ++d0) {
      cand[0] = stepUlp(base0, d0);
      for (let d1: number = -ulpRadius; d1 <= ulpRadius && best.err > 0; ++d1) {
        cand[1] = stepUlp(base1, d1);
        for (let d2: number = -ulpRadius; d2 <= ulpRadius && best.err > 0; ++d2) {
          cand[2] = stepUlp(base2, d2);
          const next = evalErr(cand);
          if (next.err < best.err) {
            best = next;
            bestQdd = [cand[0], cand[1], cand[2], cand[3]];
          }
        }
      }
    }
    return { qdd: bestQdd, err: best.err };
  };

  let bestDq: readonly [number, number, number, number] = initialDq;
  let bestRes = solveForDq(initialDq, initialAlpha, initialQdd, 2);
  if (bestRes.err === 0) return { edgeDq: bestDq, qdd: bestRes.qdd };

  // Search tiny <= 3 ULP nudges on the 3 non-dominant components of edgeDq in L1 order,
  // re-orthogonalizing edgeDq[dom] so Q.dot(edgeDq, edgeQ) === 0 holds bit-for-bit.
  const free: readonly [number, number, number] =
    dom === 3 ? [0, 1, 2] : dom === 0 ? [1, 2, 3] : dom === 1 ? [0, 2, 3] : [0, 1, 3];
  for (let radius: number = 1; radius <= 3 && bestRes.err > 0; ++radius) {
    for (let s0: number = -radius; s0 <= radius && bestRes.err > 0; ++s0) {
      for (let s1: number = -radius; s1 <= radius && bestRes.err > 0; ++s1) {
        for (let s2: number = -radius; s2 <= radius && bestRes.err > 0; ++s2) {
          if (Math.max(Math.abs(s0), Math.abs(s1), Math.abs(s2)) !== radius) continue;
          const trial: [number, number, number, number] = [
            initialDq[0],
            initialDq[1],
            initialDq[2],
            initialDq[3],
          ];
          trial[free[0]] = stepUlp(initialDq[free[0]]!, s0);
          trial[free[1]] = stepUlp(initialDq[free[1]]!, s1);
          trial[free[2]] = stepUlp(initialDq[free[2]]!, s2);
          let otherDot: number = 0;
          for (let c: number = 0; c < 4; ++c)
            if (c !== dom) otherDot += trial[c]! * edgeQ[c]!;
          trial[dom] = -otherDot / edgeQ[dom]!;
          const res = solveForDq(trial, initialAlpha, null, 1);
          if (res.err < bestRes.err) {
            bestDq = trial;
            bestRes = res;
          }
        }
      }
    }
  }
  return { edgeDq: bestDq, qdd: bestRes.qdd };
}

/** C² two-piece cubic on `[0, h0]` and `[h0, h0 + h1]` matching `(a, u, g)` at `0` and `(b, v)` at `h0 + h1`. */
function writeLeftSplit(
  left: Float64Array,
  right: Float64Array,
  offset: number,
  h0: number,
  h1: number,
  a: number,
  u: number,
  b: number,
  v: number,
  g: number,
): void {
  const h: number = h0 + h1;
  const delta: number = b - a - h * (u + 0.5 * g * h);
  const dv: number = v - u - g * h;
  const d0: number = (delta - (h1 / 3) * dv) / (h0 * h * h);
  const d1: number = (dv - 3 * d0 * h0 * (h0 + 2 * h1)) / (3 * h1 * h1);
  const c0: number = g / 2;
  left[offset] = a;
  left[offset + 1] = u;
  left[offset + 2] = c0;
  left[offset + 3] = d0;
  right[offset] = a + h0 * (u + h0 * (c0 + h0 * d0));
  right[offset + 1] = u + h0 * (g + 3 * h0 * d0);
  right[offset + 2] = c0 + 3 * h0 * d0;
  right[offset + 3] = d1;
}

/** C² two-piece cubic on `[0, h0]` and `[h0, h0 + h1]` matching `(a, u)` at `0` and `(b, v, g)` at `h0 + h1`. */
function writeRightSplit(
  left: Float64Array,
  right: Float64Array,
  offset: number,
  h0: number,
  h1: number,
  a: number,
  u: number,
  b: number,
  v: number,
  g: number,
): void {
  const h: number = h0 + h1;
  const deltaRev: number = a - b - h * (-v + 0.5 * g * h);
  const dvRev: number = v - u - g * h;
  const dRev: number = (deltaRev - (h0 / 3) * dvRev) / (h1 * h * h);
  const d1: number = -dRev;
  const d0: number = -((dvRev - 3 * dRev * h1 * (h1 + 2 * h0)) / (3 * h0 * h0));
  const c1: number = g / 2 - 3 * d1 * h1;
  const u1: number = v - (3 * d1 * h1 + 2 * c1) * h1;
  const a1: number = b - ((d1 * h1 + c1) * h1 + u1) * h1;
  left[offset] = a;
  left[offset + 1] = u;
  left[offset + 2] = c1 - 3 * d0 * h0;
  left[offset + 3] = d0;
  right[offset] = a1;
  right[offset + 1] = u1;
  right[offset + 2] = c1;
  right[offset + 3] = d1;
}
