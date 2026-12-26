import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Tolerance of unit quaternion length at knots, matching `checkCurve`. */
const UNIT: number = 1e-6;

/** Minimum allowed quaternion norm at the midpoint of a piece, matching `checkCurve`. */
const MIDDLE: number = 0.5;

/** Target midpoint norm when re-projecting an invalid attitude piece onto S^3. */
const SUBDIVIDE_MID: number = 0.75;

/** Maximum dyadic subdivisions per invalid piece during S^3 re-projection. */
const MAX_SPLITS: number = 8;

/** Threshold below which a quaternion is treated as degenerate during projection. */
const ZERO_NORM: number = 1e-12;

/**
 * Re-project a composed attitude curve onto S^3 only when it violates unit-sphere validity.
 *
 * Already-valid attitude curves (including cut pieces whose interior knots stay within the
 * chord allowance of surrounding unit knots) are returned untouched. When additive composition
 * or cutting pushes knots off S^3 or produces an interior dip below `0.5`, each piece is refit
 * from its exact normalized samples `u = q / ||q||`, `u' = (q' - u (u . q')) / ||q||` with
 * hemisphere alignment and bounded midpoint subdivision so every knot has length 1 and every
 * piece midpoint stays at least `0.5`.
 */
export function unitAttitude(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  if (curve.kind !== "attitude") return curve;
  if (isValidAttitude(curve)) return curve;

  const { times, coefficients } = curve;
  const pieces: number = times.length - 1;
  const outTimes: number[] = [times[0]!];
  const outCoeffs: number[] = [];
  let prevEnd: readonly [number, number, number, number] | null = null;

  for (let i: number = 0; i < pieces; ++i) {
    const t0: number = times[i]!;
    const t1: number = times[i + 1]!;
    const base: number = 16 * i;
    prevEnd = emitPiece(
      coefficients,
      base,
      t0,
      t0,
      t1,
      0,
      prevEnd,
      outTimes,
      outCoeffs,
    );
  }

  return {
    kind: "attitude",
    width: 4,
    times: Float64Array.from(outTimes),
    coefficients: Float64Array.from(outCoeffs),
    ...(curve.repeats === undefined ? {} : { repeats: curve.repeats }),
  };
}

function isValidAttitude(curve: IAutoMovieStagedCurve): boolean {
  const { times, coefficients } = curve;
  const pieces: number = times.length - 1;
  const lengths: (readonly [number, number, number])[] = [];
  for (let i: number = 0; i < pieces; ++i) {
    const span: number = times[i + 1]! - times[i]!;
    lengths.push([
      pieceNormAt(coefficients, 16 * i, 0),
      certifiedPieceMinNorm(coefficients, 16 * i, 0, span, MIDDLE),
      pieceNormAt(coefficients, 16 * i, span),
    ]);
  }
  const isNear = (length: number, most: number): boolean =>
    Math.abs(length - 1) <= most;
  const isUnit = (knot: number): boolean =>
    (knot === 0 || isNear(lengths[knot - 1]![2], UNIT)) &&
    (knot === pieces || isNear(lengths[knot]![0], UNIT));
  const isWhole = (length: number, knot: number): boolean =>
    isNear(length, UNIT) ||
    isNear(length, UNIT + leavesSphereAt(curve, knot, isUnit));
  for (let i: number = 0; i < pieces; ++i) {
    const [begin, middle, end] = lengths[i]!;
    if (!isWhole(begin, i) || !isWhole(end, i + 1) || !(middle >= MIDDLE))
      return false;
  }
  return true;
}

/** Sound whole-piece lower bound on `||q(u)||` over `u in [a, b]` via exact quadratic derivative bounds. */
function certifiedPieceMinNorm(
  coefficients: Float64Array,
  base: number,
  a: number,
  b: number,
  threshold: number,
  depth: number = 0,
): number {
  const mid: number = a + (b - a) / 2;
  let sq: number = 0;
  let lipSq: number = 0;
  for (let c: number = 0; c < 16; c += 4) {
    const c0: number = coefficients[base + c]!;
    const c1: number = coefficients[base + c + 1]!;
    const c2: number = coefficients[base + c + 2]!;
    const c3: number = coefficients[base + c + 3]!;
    const val: number = c0 + mid * (c1 + mid * (c2 + mid * c3));
    sq += val * val;
    const da: number = Math.abs(c1 + a * (2 * c2 + 3 * c3 * a));
    const db: number = Math.abs(c1 + b * (2 * c2 + 3 * c3 * b));
    let maxD: number = da > db ? da : db;
    if (c3 !== 0) {
      const vertex: number = -c2 / (3 * c3);
      if (vertex > a && vertex < b) {
        const dv: number = Math.abs(c1 + vertex * (2 * c2 + 3 * c3 * vertex));
        if (dv > maxD) maxD = dv;
      }
    }
    lipSq += maxD * maxD;
  }
  const midNorm: number = Math.sqrt(sq);
  if (midNorm < threshold) return midNorm;
  const lb: number = midNorm - 0.5 * (b - a) * Math.sqrt(lipSq);
  if (lb >= threshold) return lb;
  if (depth >= 12 || !(mid > a && mid < b)) return Math.max(0, lb);
  const left: number = certifiedPieceMinNorm(coefficients, base, a, mid, threshold, depth + 1);
  if (left < threshold) return left;
  return certifiedPieceMinNorm(coefficients, base, mid, b, threshold, depth + 1);
}

function leavesSphereAt(
  { times, coefficients }: IAutoMovieStagedCurve,
  knot: number,
  isUnit: (knot: number) => boolean,
): number {
  const last: number = times.length - 1;
  let before: number = knot - 1;
  let after: number = knot + 1;
  while (before >= 0 && !isUnit(before)) --before;
  while (after <= last && !isUnit(after)) ++after;
  if (before < 0 || after > last) return 0;
  let squared: number = 0;
  for (let c: number = 0; c < 16; c += 4) {
    const end: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      16 * (after - 1) + c,
      times[after]! - times[after - 1]!,
    );
    const mid: number = (coefficients[16 * before + c]! + end) / 2;
    squared += mid * mid;
  }
  return 1 - Math.sqrt(squared);
}

function pieceNormAt(
  coefficients: Float64Array,
  base: number,
  u: number,
): number {
  let squared: number = 0;
  for (let c: number = 0; c < 16; c += 4) {
    const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      base + c,
      u,
    );
    squared += value * value;
  }
  return Math.sqrt(squared);
}

function evalProjected(
  coefficients: Float64Array,
  base: number,
  u: number,
  fallback: readonly [number, number, number, number],
): {
  readonly q: [number, number, number, number];
  readonly dq: [number, number, number, number];
} {
  let q0: number = 0;
  let q1: number = 0;
  let q2: number = 0;
  let q3: number = 0;
  let d0: number = 0;
  let d1: number = 0;
  let d2: number = 0;
  let d3: number = 0;
  for (let c: number = 0; c < 4; ++c) {
    const at: number = base + 4 * c;
    const c0: number = coefficients[at]!;
    const c1: number = coefficients[at + 1]!;
    const c2: number = coefficients[at + 2]!;
    const c3: number = coefficients[at + 3]!;
    const val: number = c0 + u * (c1 + u * (c2 + u * c3));
    const rate: number = c1 + u * (2 * c2 + 3 * c3 * u);
    if (c === 0) {
      q0 = val;
      d0 = rate;
    } else if (c === 1) {
      q1 = val;
      d1 = rate;
    } else if (c === 2) {
      q2 = val;
      d2 = rate;
    } else {
      q3 = val;
      d3 = rate;
    }
  }
  const r2: number = q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3;
  if (!(r2 > ZERO_NORM * ZERO_NORM)) {
    return {
      q: [fallback[0], fallback[1], fallback[2], fallback[3]],
      dq: [0, 0, 0, 0],
    };
  }
  const r: number = Math.sqrt(r2);
  const inv: number = 1 / r;
  const u0: number = q0 * inv;
  const u1: number = q1 * inv;
  const u2: number = q2 * inv;
  const u3: number = q3 * inv;
  const dot: number = u0 * d0 + u1 * d1 + u2 * d2 + u3 * d3;
  return {
    q: [u0, u1, u2, u3],
    dq: [
      (d0 - u0 * dot) * inv,
      (d1 - u1 * dot) * inv,
      (d2 - u2 * dot) * inv,
      (d3 - u3 * dot) * inv,
    ],
  };
}

function alignWith(
  sample: {
    readonly q: [number, number, number, number];
    readonly dq: [number, number, number, number];
  },
  ref: readonly [number, number, number, number],
): void {
  const dot: number =
    sample.q[0] * ref[0] +
    sample.q[1] * ref[1] +
    sample.q[2] * ref[2] +
    sample.q[3] * ref[3];
  if (dot >= 0) return;
  for (let c: number = 0; c < 4; ++c) {
    sample.q[c] = -sample.q[c]!;
    sample.dq[c] = -sample.dq[c]!;
  }
}

function emitPiece(
  coefficients: Float64Array,
  base: number,
  pieceStart: number,
  a: number,
  b: number,
  depth: number,
  prevEnd: readonly [number, number, number, number] | null,
  outTimes: number[],
  outCoeffs: number[],
): readonly [number, number, number, number] {
  const fallback: readonly [number, number, number, number] = prevEnd ?? [
    0, 0, 0, 1,
  ];
  const start = evalProjected(coefficients, base, a - pieceStart, fallback);
  if (prevEnd !== null) alignWith(start, prevEnd);
  const end = evalProjected(coefficients, base, b - pieceStart, start.q);
  alignWith(end, start.q);

  const span: number = b - a;
  const buf: Float64Array = new Float64Array(16);
  for (let c: number = 0; c < 4; ++c) {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      buf,
      4 * c,
      span,
      start.q[c]!,
      start.dq[c]!,
      end.q[c]!,
      end.dq[c]!,
    );
  }
  const midNorm: number = certifiedPieceMinNorm(buf, 0, 0, span, SUBDIVIDE_MID);
  if (
    midNorm >= SUBDIVIDE_MID ||
    (depth >= MAX_SPLITS && certifiedPieceMinNorm(buf, 0, 0, span, MIDDLE) >= MIDDLE)
  ) {
    outTimes.push(b);
    for (let k: number = 0; k < 16; ++k) outCoeffs.push(buf[k]!);
    return end.q;
  }
  const mid: number = a + span / 2;
  if (depth < MAX_SPLITS && mid > a && mid < b) {
    const afterLeft = emitPiece(
      coefficients,
      base,
      pieceStart,
      a,
      mid,
      depth + 1,
      prevEnd,
      outTimes,
      outCoeffs,
    );
    return emitPiece(
      coefficients,
      base,
      pieceStart,
      mid,
      b,
      depth + 1,
      afterLeft,
      outTimes,
      outCoeffs,
    );
  }
  // At subdivision depth limit with extreme tangent rates, fall back to zero-rate S^3 chord
  // whose midpoint norm is >= 1 / sqrt(2) > 0.5 because start.q . end.q >= 0.
  for (let c: number = 0; c < 4; ++c) {
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      buf,
      4 * c,
      span,
      start.q[c]!,
      0,
      end.q[c]!,
      0,
    );
  }
  outTimes.push(b);
  for (let k: number = 0; k < 16; ++k) outCoeffs.push(buf[k]!);
  return end.q;
}
