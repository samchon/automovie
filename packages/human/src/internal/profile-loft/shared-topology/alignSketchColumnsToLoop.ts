import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sampleSketchInto } from "./sampleSketchInto";

/**
 * Align a closed loop of `M` target positions (flat or tuple array) to a sketch's periodic
 * column coordinate `[0, C)` with zero twist and guaranteed matching traversal direction.
 * Uses flat Float64Array buffers for zero inner-loop allocations.
 */
export function alignSketchColumnsToLoop(
  sketch: IHumanSkinSketch,
  rowF: number,
  targetLoop: readonly AutoMovieVector3Tuple[],
  mirrorX: boolean = false,
  landmarks?: readonly number[],
): Float64Array {
  const m: number = targetLoop.length;
  const cCount: number = sketch.rows[0]!.length;
  const ringBuf: Float64Array = new Float64Array(cCount * 3);
  for (let c: number = 0; c < cCount; ++c) {
    sampleSketchInto(sketch, rowF, c, mirrorX, ringBuf, c * 3);
  }
  const tBuf: Float64Array = new Float64Array(m * 3);
  const loopArc: Float64Array = new Float64Array(m);
  let totalLoopArc: number = 0;
  for (let k: number = 0; k < m; ++k) {
    const a = targetLoop[k]!;
    tBuf[3 * k] = a[0];
    tBuf[3 * k + 1] = a[1];
    tBuf[3 * k + 2] = a[2];
    loopArc[k] = totalLoopArc;
    const b = targetLoop[k + 1 === m ? 0 : k + 1]!;
    totalLoopArc += AutoMovieGeometryMath.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const arc: Float64Array = new Float64Array(cCount + 1);
  for (let i: number = 0; i < cCount; ++i) {
    const j: number = (i + 1) % cCount;
    arc[i + 1] = arc[i]! + AutoMovieGeometryMath.hypot(
      ringBuf[3 * j]! - ringBuf[3 * i]!,
      ringBuf[3 * j + 1]! - ringBuf[3 * i + 1]!,
      ringBuf[3 * j + 2]! - ringBuf[3 * i + 2]!,
    );
  }
  const perimeter: number = arc[cCount]!;
  const wrap = (x: number): number => (x % cCount + cCount) % cCount;
  // An unequal column density changes the inverse arc map. Fitting
  // fractions of the column count would twist the transmitted phase.
  const column = (start: number, dir: number, k: number): number => {
    if (!perimeter || !totalLoopArc) return wrap(start + dir * cCount * k / m);
    const raw: number = arc[start]! + dir * perimeter * (loopArc[k]! / totalLoopArc);
    const target: number = raw - perimeter * Math.floor(raw / perimeter);
    let lo: number = 0;
    let hi: number = cCount;
    while (lo + 1 < hi) {
      const mid: number = (lo + hi) >> 1;
      if (arc[mid]! <= target) lo = mid;
      else hi = mid;
    }
    const span: number = arc[hi]! - arc[lo]!;
    return wrap(lo + (span ? (target - arc[lo]!) / span : 0));
  };

  let bestScore: number = Infinity;
  let bestStart: number = 0;
  let bestDir: number = 1;
  for (const dir of [1, -1] as const) {
    for (let start: number = 0; start < cCount; ++start) {
      let score: number = 0;
      for (let k: number = 0; k < m; ++k) {
        const cf: number = column(start, dir, k);
        const c0: number = Math.floor(cf);
        const ro: number = c0 * 3;
        const next: number = c0 + 1 === cCount ? 0 : ro + 3;
        const t: number = cf - c0;
        const to: number = k * 3;
        const dx: number = tBuf[to]! - (ringBuf[ro]! + t * (ringBuf[next]! - ringBuf[ro]!));
        const dy: number = tBuf[to + 1]! - (ringBuf[ro + 1]! + t * (ringBuf[next + 1]! - ringBuf[ro + 1]!));
        const dz: number = tBuf[to + 2]! - (ringBuf[ro + 2]! + t * (ringBuf[next + 2]! - ringBuf[ro + 2]!));
        score += dx * dx + dy * dy + dz * dz;
        // Remaining squares cannot improve a tie. Keep the first traversal.
        if (score >= bestScore) break;
      }
      if (score < bestScore) {
        bestScore = score;
        bestStart = start;
        bestDir = dir;
      }
    }
  }
  const out: Float64Array = new Float64Array(m);
  for (let k: number = 0; k < m; ++k) {
    out[k] = column(bestStart, bestDir, k);
    loopArc[k] = wrap(bestDir * (out[k]! - bestStart));
  }
  if (!landmarks?.length) return out;
  // Fix each named extremum in a disjoint interval of the fitted turn,
  // then transport arc distance separately between successive extrema.
  const n: number = landmarks.length;
  const anchors: number[] = [];
  const offset = (i: number): number => loopArc[landmarks[(i + n) % n]!]! + cCount * Math.floor(i / n);
  for (let i: number = 0; i < n; ++i) {
    const p = targetLoop[landmarks[i]!]!;
    const low: number = (offset(i - 1) + offset(i)) / 2;
    const high: number = (offset(i) + offset(i + 1)) / 2;
    let nearest: number = Infinity;
    let chosen: number = offset(i);
    for (let j: number = Math.floor(low) + 1; j < high; ++j) {
      const c: number = 3 * wrap(bestStart + bestDir * j);
      const x: number = p[0] - ringBuf[c]!;
      const y: number = p[1] - ringBuf[c + 1]!;
      const z: number = p[2] - ringBuf[c + 2]!;
      const d: number = x * x + y * y + z * z;
      if (d < nearest) {
        nearest = d;
        chosen = j;
      }
    }
    anchors.push(bestStart + bestDir * chosen);
  }
  anchors.push(anchors[0]! + bestDir * cCount);
  const lengthAt = (c: number): number => {
    const k: number = Math.floor(wrap(c));
    return arc[cCount]! * Math.floor(c / cCount) + arc[k]! + (arc[k + 1]! - arc[k]!) * (c - Math.floor(c));
  };
  for (let i: number = 0; i < n; ++i) {
    const a: number = landmarks[i]!;
    const b: number = landmarks[i + 1] ?? landmarks[0]! + m;
    let distance: number = 0;
    for (let j: number = a; j < b; ++j) {
      const p = targetLoop[j % m]!;
      const q = targetLoop[(j + 1) % m]!;
      loopArc[j % m] = distance;
      distance += AutoMovieGeometryMath.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    }
    const from: number = lengthAt(anchors[i]!);
    const to: number = lengthAt(anchors[i + 1]!);
    let c: number = bestDir === 1 ? Math.floor(anchors[i]!) : Math.ceil(anchors[i]!);
    for (let j: number = a; j < b; ++j) {
      const target: number = from + (to - from) * (distance ? loopArc[j % m]! / distance : (j - a) / (b - a));
      while (bestDir * (lengthAt(c + bestDir) - target) < 0 && bestDir * (c - anchors[i + 1]!) < 0)
        c += bestDir;
      const span: number = lengthAt(c + bestDir) - lengthAt(c);
      out[j % m] = wrap(c + (span ? bestDir * (target - lengthAt(c)) / span : 0));
    }
  }
  return out;
}
