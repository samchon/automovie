import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const MAX_DEPTH: number = 24;
const STACK_SLOTS: number = MAX_DEPTH + 1;
/**
 * Enclose a convex rational end between chord and control-polygon lengths.
 * Closing the convex arc by its chord gives a convex body inside the closed
 * control polygon; monotonicity of convex perimeter proves the upper bound.
 * Positive rational de Casteljau subdivision retains those premises. This
 * uses the geometric subdivision principle of Gravesen's rational-curve
 * length work (1997), not the polynomial-only estimator's degree formula.
 * Null when the subdivision exhausts its work or depth.
 */
export function endLength(
  patch: IAutoMovieConicHermite.IPatch,
  tolerance: number,
  axisScale: readonly [number, number] = [1, 1],
): number | null {
  const weights: readonly number[] = patch.weights;
  const scale: number = Math.max(
    weights[0]!,
    weights[1]!,
    weights[2]!,
    weights[3]!,
  );
  const stack: Float64Array = new Float64Array(STACK_SLOTS * CONTROL_STRIDE);
  const tolerances: Float64Array = new Float64Array(STACK_SLOTS);
  const depths: Int32Array = new Int32Array(STACK_SLOTS);
  for (let i: number = 0; i < 4; ++i) {
    const pt: readonly [number, number] = patch.points[i]!;
    const w: number = weights[i]! / scale;
    const off: number = i * 3;
    stack[off] = pt[0] * w;
    stack[off + 1] = pt[1] * w;
    stack[off + 2] = w;
  }
  tolerances[0] = tolerance;
  depths[0] = 0;
  let sp: number = 1;
  let total: number = 0;
  let visits: number = 0;
  const sx: number = patch.deficit * axisScale[0];
  const sy: number = patch.height * axisScale[1];

  while (sp > 0) {
    if (++visits > 8192) return null;
    --sp;
    const base: number = sp * CONTROL_STRIDE;
    const curTol: number = tolerances[sp]!;
    const curDepth: number = depths[sp]!;

    const x0: number = stack[base]!;
    const y0: number = stack[base + 1]!;
    const w0: number = stack[base + 2]!;
    const x1: number = stack[base + 3]!;
    const y1: number = stack[base + 4]!;
    const w1: number = stack[base + 5]!;
    const x2: number = stack[base + 6]!;
    const y2: number = stack[base + 7]!;
    const w2: number = stack[base + 8]!;
    const x3: number = stack[base + 9]!;
    const y3: number = stack[base + 10]!;
    const w3: number = stack[base + 11]!;

    const invW0: number = 1 / w0;
    const invW1: number = 1 / w1;
    const invW2: number = 1 / w2;
    const invW3: number = 1 / w3;
    const p0x: number = sx * (x0 * invW0);
    const p0y: number = sy * (y0 * invW0);
    const p1x: number = sx * (x1 * invW1);
    const p1y: number = sy * (y1 * invW1);
    const p2x: number = sx * (x2 * invW2);
    const p2y: number = sy * (y2 * invW2);
    const p3x: number = sx * (x3 * invW3);
    const p3y: number = sy * (y3 * invW3);

    const lower: number = fastHypot2(p3x - p0x, p3y - p0y);
    const upper: number =
      fastHypot2(p1x - p0x, p1y - p0y) +
      fastHypot2(p2x - p1x, p2y - p1y) +
      fastHypot2(p3x - p2x, p3y - p2y);
    const floor: number = 64 * Number.EPSILON * (upper + lower);
    if (upper - lower <= Math.max(2 * curTol, floor)) {
      total += (lower + upper) / 2;
      continue;
    }
    if (curDepth >= MAX_DEPTH) return null;

    // De Casteljau midpoint subdivision in homogeneous coordinates.
    const m01x: number = (x0 + x1) / 2;
    const m01y: number = (y0 + y1) / 2;
    const m01w: number = (w0 + w1) / 2;
    const m12x: number = (x1 + x2) / 2;
    const m12y: number = (y1 + y2) / 2;
    const m12w: number = (w1 + w2) / 2;
    const m23x: number = (x2 + x3) / 2;
    const m23y: number = (y2 + y3) / 2;
    const m23w: number = (w2 + w3) / 2;

    const q0x: number = (m01x + m12x) / 2;
    const q0y: number = (m01y + m12y) / 2;
    const q0w: number = (m01w + m12w) / 2;
    const q1x: number = (m12x + m23x) / 2;
    const q1y: number = (m12y + m23y) / 2;
    const q1w: number = (m12w + m23w) / 2;

    const rx: number = (q0x + q1x) / 2;
    const ry: number = (q0y + q1y) / 2;
    const rw: number = (q0w + q1w) / 2;

    const nextTol: number = curTol / 2;
    const nextDepth: number = curDepth + 1;

    // Push right half first, then left half on top (identical pop order).
    const rBase: number = base;
    stack[rBase] = rx;
    stack[rBase + 1] = ry;
    stack[rBase + 2] = rw;
    stack[rBase + 3] = q1x;
    stack[rBase + 4] = q1y;
    stack[rBase + 5] = q1w;
    stack[rBase + 6] = m23x;
    stack[rBase + 7] = m23y;
    stack[rBase + 8] = m23w;
    stack[rBase + 9] = x3;
    stack[rBase + 10] = y3;
    stack[rBase + 11] = w3;
    tolerances[sp] = nextTol;
    depths[sp] = nextDepth;

    const lSlot: number = sp + 1;
    const lBase: number = lSlot * CONTROL_STRIDE;
    stack[lBase] = x0;
    stack[lBase + 1] = y0;
    stack[lBase + 2] = w0;
    stack[lBase + 3] = m01x;
    stack[lBase + 4] = m01y;
    stack[lBase + 5] = m01w;
    stack[lBase + 6] = q0x;
    stack[lBase + 7] = q0y;
    stack[lBase + 8] = q0w;
    stack[lBase + 9] = rx;
    stack[lBase + 10] = ry;
    stack[lBase + 11] = rw;
    tolerances[lSlot] = nextTol;
    depths[lSlot] = nextDepth;
    sp += 2;
  }
  return total;
}

const CONTROL_STRIDE: number = 12;

function fastHypot2(dx: number, dy: number): number {
  const ax: number = dx < 0 ? -dx : dx;
  const ay: number = dy < 0 ? -dy : dy;
  const max: number = ax > ay ? ax : ay;
  if (max === 0) return 0;
  if (max > 1e-150 && max < 1e150) return Math.sqrt(dx * dx + dy * dy);
  return hypotBinary64(dx, dy);
}
