import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { compiledJoinSided } from "./compiledJoinSided";

/**
 * Intersect ray `(dx, dy)` with arc `index` of a compiled section, writing the
 * admitted hit into {@link CHAIN_RAY_HIT} with zero heap allocations.
 *
 * Preserves the exact IEEE-754 operation order, `1e-15` near-linear guard,
 * `[-1e-12, 1 + 1e-12]` root admission window, and `reach > 0` selection of
 * `read` + `evaluate`.
 */
export function solveCompiledArcRay(
  compiled: ICompiledChainSection,
  index: number,
  p: number,
  dx: number,
  dy: number,
  pointOnly: boolean = false,
): boolean {
  const arcs: Float64Array = compiled.arcs;
  const base: number = index << 3;
  if (p > arcs[base]!) return false;
  const p0x: number = arcs[base + 1]!;
  const p0y: number = arcs[base + 2]!;
  const ax: number = arcs[base + 3]!;
  const ay: number = arcs[base + 4]!;
  const p2x: number = arcs[base + 5]!;
  const p2y: number = arcs[base + 6]!;
  const w: number = arcs[base + 7]!;

  const alpha: number = dx * p0y - dy * p0x;
  const beta: number = dx * ay - dy * ax;
  const gamma: number = dx * p2y - dy * p2x;

  // alpha (1 - t)^2 + 2 w beta t (1 - t) + gamma t^2 = 0, as A t^2 + B t + C = 0.
  const A: number = alpha - 2 * w * beta + gamma;
  const B: number = 2 * w * beta - 2 * alpha;
  const C: number = alpha;

  let rootCount: number = 0;
  let r0: number = 0;
  let r1: number = 0;
  if (Math.abs(A) <= 1e-15 * (Math.abs(B) + Math.abs(C))) {
    if (B !== 0) {
      r0 = -C / B;
      rootCount = 1;
    }
  } else {
    const disc: number = B * B - 4 * A * C;
    if (disc >= 0) {
      const q: number = -0.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(disc));
      r0 = q / A;
      rootCount = 1;
      if (q !== 0) {
        r1 = C / q;
        rootCount = 2;
      }
    }
  }

  let found: boolean = false;
  let along: number = -Infinity;
  let bestT: number = 0;
  let bestX: number = 0;
  let bestY: number = 0;
  let numeratorX: number = 0;
  let numeratorY: number = 0;
  for (let k: number = 0; k < rootCount; ++k) {
    const t: number = k === 0 ? r0 : r1;
    if (t < -1e-12 || t > 1 + 1e-12) continue;
    const clamped: number = Math.min(1, Math.max(0, t));
    const s: number = 1 - clamped;
    const b0: number = s * s;
    const b1: number = 2 * w * s * clamped;
    const b2: number = clamped * clamped;
    const den: number = b0 + b1 + b2;
    const nx: number = b0 * p0x + b1 * ax + b2 * p2x;
    const ny: number = b0 * p0y + b1 * ay + b2 * p2y;
    const px: number = nx / den;
    const py: number = ny / den;
    const reach: number = px * dx + py * dy;
    if (reach > 0 && reach > along) {
      along = reach;
      bestT = clamped;
      bestX = px;
      bestY = py;
      numeratorX = nx;
      numeratorY = ny;
      found = true;
    }
  }
  if (!found) return false;
  if (pointOnly) {
    // Native point reads require phase advance at the selected root.
    // Test its original numerator without reconstructing it from the point.
    const u: number = 1 - bestT;
    const db0: number = -2 * u;
    const db1: number = 2 * w * (u - bestT);
    const db2: number = 2 * bestT;
    const ntx: number = db0 * p0x + db1 * ax + db2 * p2x;
    const nty: number = db0 * p0y + db1 * ay + db2 * p2y;
    if (numeratorX * nty - numeratorY * ntx <= 0) return false;
  }
  CHAIN_RAY_HIT.index = index;
  CHAIN_RAY_HIT.t = bestT;
  CHAIN_RAY_HIT.x = bestX;
  CHAIN_RAY_HIT.y = bestY;
  CHAIN_RAY_HIT.sided =
    !pointOnly && p === compiled.spanStart[index]! && compiledJoinSided(compiled, index);
  return true;
}
