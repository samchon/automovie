import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { boundAttitude } from "../staged-motion/boundAttitude";
import { checkAttitude } from "../staged-motion/checkAttitude";
import { boundsProjection } from "./boundsProjection";

/**
 * Re-project a composed attitude curve onto S^3 only when it violates unit-sphere validity.
 *
 * Already-valid attitude curves (including cut pieces whose interior knots stay within the
 * chord allowance of surrounding unit knots) are returned untouched. When additive composition
 * or cutting pushes knots off S^3 or produces an interior dip below `0.5`, each piece is refit
 * from its exact normalized samples `u = q / ||q||`, `u' = (q' - u (u . q')) / ||q||` with
 * hemisphere alignment and bounded midpoint subdivision so every knot has length 1 and every
 * piece stays at least `0.5` in length. Check the normalized direction over the
 * whole span. Report the first interval without a proof, including a zero source.
 *
 * @param degrees Angular tolerance of the staging. Standalone repairs use a tenth of a degree.
 */
export function unitAttitude(
  curve: IAutoMovieStagedCurve,
  degrees: number = 0.1,
  undecided?: (start: number, end: number) => void,
): IAutoMovieStagedCurve {
  if (curve.kind !== "attitude") return curve;
  if (curve.terminal) {
    const held = curve.terminal;
    const size = Math.max(
      Math.abs(held[0]!), Math.abs(held[1]!), Math.abs(held[2]!), Math.abs(held[3]!),
    );
    if (size === 0 || AutoMovieGeometryMath.overflowsBinary64(size)) {
      const last = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
        curve.times, curve.times.length - 1, (curve.repeats?.count ?? 1) - 1,
      );
      undecided?.(last, last);
      undecided = undefined;
      curve = { ...curve, terminal: Float64Array.of(0, 0, 0, 1) };
    } else {
      // The direction can be represented even when its length cannot.
      let sum = 0;
      for (const value of held) {
        const part = value / size;
        sum += part * part;
      }
      const norm = Math.sqrt(sum);
      if (Math.abs(size * norm - 1) > checkAttitude.UNIT)
        curve = { ...curve, terminal: held.map((value) => (value / size) / norm) };
    }
  }
  const fault = checkAttitude(curve);
  if (fault === null) return curve;
  if (fault.found === null) {
    undecided?.(curve.times[fault.piece]!, curve.times[fault.piece + 1]!);
    return curve;
  }

  const { times, coefficients } = curve;
  const pieces: number = times.length - 1;
  const outTimes: number[] = [times[0]!];
  const outCoeffs: number[] = [];
  const buf: Float64Array = new Float64Array(16);
  const source = new Float64Array(16);
  let prevEnd: readonly [number, number, number, number] | null = null;
  let terminal = curve.terminal;

  for (let i: number = 0; i < pieces; ++i) {
    const t0: number = times[i]!;
    const t1: number = times[i + 1]!;
    const base: number = 16 * i;
    const startSample: ISample = evalProjected(coefficients, base, 0, source);
    const empty = source.every((value) => value === 0);
    const endSample: ISample = evalProjected(coefficients, base, t1 - t0);
    const originalEnd = terminal && i === pieces - 1 ? endSample.q.slice() : undefined;
    const stack: ISpanTask[] = [
      { a: t0, b: t1, depth: 0, start: startSample, end: endSample },
    ];
    while (stack.length > 0) {
      const task: ISpanTask = stack.pop()!;
      const { a, b, depth, start, end } = task;
      const fallback: readonly [number, number, number, number] = prevEnd ?? [
        0, 0, 0, 1,
      ];
      if (start.degenerate) {
        start.q[0] = fallback[0];
        start.q[1] = fallback[1];
        start.q[2] = fallback[2];
        start.q[3] = fallback[3];
      } else if (prevEnd !== null) {
        alignWith(start, prevEnd);
      }
      if (end.degenerate) {
        end.q[0] = start.q[0];
        end.q[1] = start.q[1];
        end.q[2] = start.q[2];
        end.q[3] = start.q[3];
      } else {
        alignWith(end, start.q);
      }

      const span: number = b - a;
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
      const mid: number = a + span / 2;
      const divide = !empty && depth < MAX_SPLITS && mid > a && mid < b;
      const safe = boundAttitude(buf, 0, span, divide ? SUBDIVIDE_MID : checkAttitude.MIDDLE) === "safe";
      const proved = safe && !empty && boundsProjection(source, buf, t0, a, b, degrees);
      if (!proved && !divide && undecided) {
        undecided(a, b);
        undecided = undefined;
      }
      if (proved || (safe && !divide)) {
        outTimes.push(b);
        for (let k: number = 0; k < 16; ++k) outCoeffs.push(buf[k]!);
        prevEnd = [end.q[0], end.q[1], end.q[2], end.q[3]];
        continue;
      }
      if (divide) {
        const midSample: ISample = evalProjected(
          coefficients,
          base,
          mid - t0,
        );
        // Push right child first so the left child is emitted first and updates prevEnd.
        stack.push(
          { a: mid, b, depth: depth + 1, start: midSample, end },
          { a, b: mid, depth: depth + 1, start, end: midSample },
        );
        continue;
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
      prevEnd = [end.q[0], end.q[1], end.q[2], end.q[3]];
    }
    if (terminal && originalEnd && originalEnd.some((value, c) => value * endSample.q[c]! < 0))
      terminal = terminal.map((value) => -value);
  }

  return {
    kind: "attitude",
    width: 4,
    times: Float64Array.from(outTimes),
    coefficients: Float64Array.from(outCoeffs),
    ...(terminal === undefined ? {} : { terminal }),
    ...(curve.repeats === undefined ? {} : { repeats: curve.repeats }),
  };
}

/** Target minimum norm when re-projecting an invalid attitude piece onto S^3. */
const SUBDIVIDE_MID: number = 0.75;

/** Maximum dyadic subdivisions per invalid piece during S^3 re-projection. */
const MAX_SPLITS: number = 8;

/** Threshold below which a quaternion is treated as degenerate during projection. */
const ZERO_NORM: number = 1e-12;

interface ISample {
  readonly q: [number, number, number, number];
  readonly dq: [number, number, number, number];
  readonly degenerate: boolean;
}

interface ISpanTask {
  readonly a: number;
  readonly b: number;
  readonly depth: number;
  readonly start: ISample;
  readonly end: ISample;
}

function evalProjected(
  coefficients: Float64Array,
  base: number,
  u: number,
  source?: Float64Array,
): ISample {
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
    if (source) {
      source[4 * c] = c0;
      source[4 * c + 1] = c1;
      source[4 * c + 2] = c2;
      source[4 * c + 3] = c3;
    }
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
  if (r2 <= ZERO_NORM * ZERO_NORM) {
    return {
      q: [0, 0, 0, 1],
      dq: [0, 0, 0, 0],
      degenerate: true,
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
    degenerate: false,
  };
}

function alignWith(
  sample: ISample,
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
