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
  if (totalLoopArc > 1e-9) {
    const invArc: number = cCount / totalLoopArc;
    const invUni: number = cCount / m;
    // Blend 50% arc-length + 50% uniform column progression so wide bridge edges (e.g. heavyMan groin)
    // never jump >10% of the child circumference in a single quad!
    for (let k: number = 0; k < m; ++k) {
      loopArc[k] = 0.5 * (loopArc[k]! * invArc) + 0.5 * (k * invUni);
    }
  } else {
    const inv: number = cCount / m;
    for (let k: number = 0; k < m; ++k) loopArc[k] = k * inv;
  }

  let bestScore: number = Infinity;
  let bestStart: number = 0;
  let bestDir: number = 1;
  const stride: number = m >= 32 ? 2 : 1;
  for (const dir of [1, -1] as const) {
    for (let start: number = 0; start < cCount; ++start) {
      let score: number = 0;
      for (let k: number = 0; k < m; k += stride) {
        let cf: number = (start + dir * loopArc[k]!) % cCount;
        if (cf < 0) cf += cCount;
        const c0: number = Math.round(cf) % cCount;
        const ro: number = c0 * 3;
        const to: number = k * 3;
        const dx: number = tBuf[to]! - ringBuf[ro]!;
        const dy: number = tBuf[to + 1]! - ringBuf[ro + 1]!;
        const dz: number = tBuf[to + 2]! - ringBuf[ro + 2]!;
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
    let cf: number = (bestStart + bestDir * loopArc[k]!) % cCount;
    if (cf < 0) cf += cCount;
    out[k] = cf;
  }
  return out;
}
