import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewChain,
} from "@automovie/interface";

interface IRingTrigTable {
  readonly phases: Float64Array;
  readonly cos: Float64Array;
  readonly sin: Float64Array;
}

const TRIG_TABLE_MAX: number = 16;
const TRIG_TABLES: Map<number, IRingTrigTable> = new Map<
  number,
  IRingTrigTable
>();

/**
 * Sample one un-relieved conic section ring directly into world coordinates
 * without building a full view loft.
 *
 * Evaluates `AutoMovieGeometryViewChain.of` once and marches monotonically through
 * its rational-Bezier arcs at `phaseCount` uniform phases `2 * pi * j / phaseCount`
 * with cached trigonometric tables and zero per-phase heap allocations, placing
 * each planar chart point `(u, v)` onto `frame` as
 * `frame.origin + u * frame.u + v * frame.v`. Returns `null` if the chain
 * faults or any ray has no admitted intersection so callers can fall back to
 * the full view-loft path.
 */
export function sampleHumanConicRing(
  input: IAutoMovieViewChain.IInput,
  frame: IAutoMovieLoftSectionFrame,
  phaseCount: number,
): Float64Array | null {
  const section: IAutoMovieViewChain.ISection =
    AutoMovieGeometryViewChain.of(input);
  if (section.fault !== null) return null;
  const arcs: readonly IAutoMovieViewChain.IArc[] = section.arcs;
  const arcCount: number = arcs.length;
  if (arcCount === 0) return null;
  const trig: IRingTrigTable = trigTableFor(phaseCount);
  const phases: Float64Array = trig.phases;
  const cosPhi: Float64Array = trig.cos;
  const sinPhi: Float64Array = trig.sin;
  const twoPi: number = 2 * Math.PI;
  const firstPhase: number = arcs[0]!.span[0];
  const out: Float64Array = new Float64Array(3 * phaseCount);
  const ox: number = frame.origin[0];
  const oy: number = frame.origin[1];
  const oz: number = frame.origin[2];
  const ux: number = frame.u[0];
  const uy: number = frame.u[1];
  const uz: number = frame.u[2];
  const vx: number = frame.v[0];
  const vy: number = frame.v[1];
  const vz: number = frame.v[2];
  let cursor: number = 0;

  for (let j: number = 0; j < phaseCount; ++j) {
    const phi: number = phases[j]!;
    let offset: number = (phi - firstPhase) % twoPi;
    if (offset < 0) offset += twoPi;
    const p: number = firstPhase + offset;
    let index: number = cursor;
    if (
      !(
        arcs[index]!.span[0] <= p &&
        (index + 1 === arcCount || p < arcs[index + 1]!.span[0])
      )
    ) {
      if (
        index + 1 < arcCount &&
        arcs[index + 1]!.span[0] <= p &&
        (index + 2 === arcCount || p < arcs[index + 2]!.span[0])
      ) {
        index += 1;
      } else {
        let lo: number = 0;
        let hi: number = arcCount - 1;
        while (lo < hi) {
          const mid: number = (lo + hi + 1) >> 1;
          if (arcs[mid]!.span[0] <= p) lo = mid;
          else hi = mid - 1;
        }
        index = lo;
      }
      cursor = index;
    }
    const arc: IAutoMovieViewChain.IArc = arcs[index]!;
    if (p > arc.span[1]) return null;
    const dx: number = cosPhi[j]!;
    const dy: number = sinPhi[j]!;
    const p0x: number = arc.start[0];
    const p0y: number = arc.start[1];
    const ax: number = arc.control[0];
    const ay: number = arc.control[1];
    const p2x: number = arc.end[0];
    const p2y: number = arc.end[1];
    const w: number = arc.weight;

    const alpha: number = dx * p0y - dy * p0x;
    const beta: number = dx * ay - dy * ax;
    const gamma: number = dx * p2y - dy * p2x;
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
    let bestX: number = 0;
    let bestY: number = 0;
    for (let k: number = 0; k < rootCount; ++k) {
      const t: number = k === 0 ? r0 : r1;
      if (t < -1e-12 || t > 1 + 1e-12) continue;
      const clamped: number = Math.min(1, Math.max(0, t));
      const s: number = 1 - clamped;
      const b0: number = s * s;
      const b1: number = 2 * w * s * clamped;
      const b2: number = clamped * clamped;
      const den: number = b0 + b1 + b2;
      const px: number = (b0 * p0x + b1 * ax + b2 * p2x) / den;
      const py: number = (b0 * p0y + b1 * ay + b2 * p2y) / den;
      const reach: number = px * dx + py * dy;
      if (reach > 0 && reach > along) {
        along = reach;
        bestX = px;
        bestY = py;
        found = true;
      }
    }
    if (!found) return null;
    const off: number = 3 * j;
    out[off] = ox + bestX * ux + bestY * vx;
    out[off + 1] = oy + bestX * uy + bestY * vy;
    out[off + 2] = oz + bestX * uz + bestY * vz;
  }
  return out;
}

function trigTableFor(phaseCount: number): IRingTrigTable {
  const existing: IRingTrigTable | undefined = TRIG_TABLES.get(phaseCount);
  if (existing !== undefined) return existing;
  const twoPi: number = 2 * Math.PI;
  const phases: Float64Array = new Float64Array(phaseCount);
  const cos: Float64Array = new Float64Array(phaseCount);
  const sin: Float64Array = new Float64Array(phaseCount);
  for (let j: number = 0; j < phaseCount; ++j) {
    const phi: number = (twoPi * j) / phaseCount;
    phases[j] = phi;
    cos[j] = Math.cos(phi);
    sin[j] = Math.sin(phi);
  }
  const created: IRingTrigTable = { phases, cos, sin };
  if (TRIG_TABLES.size >= TRIG_TABLE_MAX) {
    const oldest: number | undefined = TRIG_TABLES.keys().next().value;
    if (oldest !== undefined) TRIG_TABLES.delete(oldest);
  }
  TRIG_TABLES.set(phaseCount, created);
  return created;
}
