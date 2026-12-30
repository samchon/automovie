import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { shapeHumanLimb } from "./shapeHumanLimb";
import { tapeHumanPoints } from "./tapeHumanPoints";

const N: number = HUMAN_TAPE_DIRECTIONS.length;
const COS: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos }) => cos);
const SIN: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ sin }) => sin);
const XS: Float64Array = new Float64Array(N);
const YS: Float64Array = new Float64Array(N);
const DEQUE_X: Float64Array = new Float64Array(2 * N + 2);
const DEQUE_Y: Float64Array = new Float64Array(2 * N + 2);

const DEQUE_D: Uint16Array = new Uint16Array(2 * N + 2);

/** Absolute lifts do not move when a free station's mean radius changes. */
function lift(terms: shapeHumanLimb.ITerms, degree: number): number {
  let height: number = 0;
  for (let i = terms.starts[degree]!, end = terms.starts[degree + 1]!; i < end; ++i)
    height += terms.values[i]!;
  return height;
}

const cross = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

/**
 * Length of a tape pulled tight round the section of one tube, in the unit of
 * the section.
 *
 * Strictly positive radii sampled in polar order (`0..359` degrees) form a
 * star-shaped simple polygon whose exact convex hull is computed in O(N) by
 * Melkman's algorithm (1987) without sorting or per-point tuple allocation.
 * Any non-positive radius or collinear start falls back to the general hull.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 * @param growth For a freely scaled section, write R dL/dR for this hull. Along an
 *   edge e the contribution is |e| minus the projection of its fixed lifts onto e.
 *   Degenerate hulls leave the correction to the ordinary tape iteration.
 */
export function tapeHumanSkin(
  radius: ((direction: number) => number) | ArrayLike<number>,
  growth?: { readonly terms: shapeHumanLimb.ITerms | undefined; value: number },
): number {
  if (growth) growth.value = 0;
  let positive: boolean = true;
  // A callback or indexed getter can itself read a tape. Finish all
  // user reads before touching the hull workspace used by the inner call.
  const samples: ArrayLike<number> = typeof radius === "function"
    ? Float64Array.from(HUMAN_TAPE_DIRECTIONS, (_, degree) => radius(degree))
    : radius instanceof Float64Array ? radius : Float64Array.from(radius);
  for (let i: number = 0; i < N; ++i) {
    const length: number = samples[i]!;
    if (length <= 0) positive = false;
    XS[i] = length * COS[i]!;
    YS[i] = length * SIN[i]!;
  }
  if (!positive) {
    const points: [number, number][] = new Array(N);
    for (let i: number = 0; i < N; ++i) points[i] = [XS[i]!, YS[i]!];
    return tapeHumanPoints(points);
  }
  // Fast check: most limb/trunk sections are strictly convex CCW polygons; sum directly with zero deque work.
  let convex: boolean = true;
  let px: number = XS[N - 1]!;
  let py: number = YS[N - 1]!;
  let cx: number = XS[0]!;
  let cy: number = YS[0]!;
  const marks = growth?.terms;
  let correction: number = 0;
  let lastLift: number = marks ? lift(marks, 0) : 0;
  let directPerim: number = 0;
  for (let i: number = 0; i < N; ++i) {
    const nx: number = XS[i + 1 === N ? 0 : i + 1]!;
    const ny: number = YS[i + 1 === N ? 0 : i + 1]!;
    const dx1: number = cx - px;
    const dy1: number = cy - py;
    const dx2: number = nx - cx;
    const dy2: number = ny - cy;
    if (dx1 * dy2 - dy1 * dx2 <= 0) {
      convex = false;
      break;
    }
    const length = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    directPerim += length;
    if (marks) {
      const j = i + 1 === N ? 0 : i + 1;
      const nextLift = lift(marks, j);
      correction += (dx2 * (nextLift * COS[j]! - lastLift * COS[i]!) +
        dy2 * (nextLift * SIN[j]! - lastLift * SIN[i]!)) / length;
      lastLift = nextLift;
    }
    px = cx;
    py = cy;
    cx = nx;
    cy = ny;
  }
  if (convex) {
    if (growth) growth.value = directPerim - correction;
    return directPerim;
  }
  const initialTurn: number = cross(XS[0]!, YS[0]!, XS[1]!, YS[1]!, XS[2]!, YS[2]!);
  if (initialTurn === 0) {
    const points: [number, number][] = new Array(N);
    for (let i: number = 0; i < N; ++i) points[i] = [XS[i]!, YS[i]!];
    return tapeHumanPoints(points);
  }
  let bot: number = N;
  let top: number = N + 3;
  if (marks) {
    DEQUE_D[top] = 2;
    DEQUE_D[bot] = 2;
    DEQUE_D[bot + 1] = initialTurn > 0 ? 0 : 1;
    DEQUE_D[bot + 2] = initialTurn > 0 ? 1 : 0;
  }
  if (initialTurn > 0) {
    DEQUE_X[bot + 1] = XS[0]!;
    DEQUE_Y[bot + 1] = YS[0]!;
    DEQUE_X[bot + 2] = XS[1]!;
    DEQUE_Y[bot + 2] = YS[1]!;
  } else {
    DEQUE_X[bot + 1] = XS[1]!;
    DEQUE_Y[bot + 1] = YS[1]!;
    DEQUE_X[bot + 2] = XS[0]!;
    DEQUE_Y[bot + 2] = YS[0]!;
  }
  DEQUE_X[bot] = XS[2]!;
  DEQUE_Y[bot] = YS[2]!;
  DEQUE_X[top] = XS[2]!;
  DEQUE_Y[top] = YS[2]!;
  for (let i: number = 3; i < N; ++i) {
    const vx: number = XS[i]!;
    const vy: number = YS[i]!;
    if (
      cross(DEQUE_X[bot]!, DEQUE_Y[bot]!, DEQUE_X[bot + 1]!, DEQUE_Y[bot + 1]!, vx, vy) > 0 &&
      cross(DEQUE_X[top - 1]!, DEQUE_Y[top - 1]!, DEQUE_X[top]!, DEQUE_Y[top]!, vx, vy) > 0
    ) continue;
    while (
      top > bot &&
      cross(DEQUE_X[top - 1]!, DEQUE_Y[top - 1]!, DEQUE_X[top]!, DEQUE_Y[top]!, vx, vy) <= 0
    ) --top;
    ++top;
    DEQUE_X[top] = vx;
    DEQUE_Y[top] = vy;
    while (
      bot < top &&
      cross(vx, vy, DEQUE_X[bot]!, DEQUE_Y[bot]!, DEQUE_X[bot + 1]!, DEQUE_Y[bot + 1]!) <= 0
    ) ++bot;
    --bot;
    DEQUE_X[bot] = vx;
    DEQUE_Y[bot] = vy;
    if (marks) {
      DEQUE_D[top] = i;
      DEQUE_D[bot] = i;
    }
  }
  const count: number = top - bot;
  let perimeter: number = 0;
  correction = 0;
  let degree = DEQUE_D[bot]!;
  if (marks) lastLift = lift(marks, degree);
  let prevX: number = DEQUE_X[bot]!;
  let prevY: number = DEQUE_Y[bot]!;
  for (let k: number = 1; k <= count; ++k) {
    const idx: number = k === count ? bot : bot + k;
    const x: number = DEQUE_X[idx]!;
    const y: number = DEQUE_Y[idx]!;
    const dx: number = x - prevX;
    const dy: number = y - prevY;
    const length = Math.sqrt(dx * dx + dy * dy);
    perimeter += length;
    if (marks) {
      const j = DEQUE_D[idx]!;
      const nextLift = lift(marks, j);
      correction += (dx * (nextLift * COS[j]! - lastLift * COS[degree]!) +
        dy * (nextLift * SIN[j]! - lastLift * SIN[degree]!)) / length;
      degree = j;
      lastLift = nextLift;
    }
    prevX = x;
    prevY = y;
  }
  if (growth) growth.value = perimeter - correction;
  return perimeter;
}
