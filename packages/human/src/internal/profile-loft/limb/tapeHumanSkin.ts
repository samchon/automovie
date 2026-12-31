import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { prepareHumanTape } from "./prepareHumanTape";
import type { shapeHumanLimb } from "./shapeHumanLimb";
import { tapeHumanPoints } from "./tapeHumanPoints";

const N: number = HUMAN_TAPE_DIRECTIONS.length;
const COS: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos }) => cos);
const SIN: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ sin }) => sin);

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
 * Non-positive radii and wholly collinear samples use the general hull.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 * @param growth For a freely scaled section, write R dL/dR for this hull. Along an
 *   edge e the contribution is |e| minus the projection of its fixed lifts onto e.
 *   Degenerate hulls leave the correction to the ordinary tape iteration.
 */
export function tapeHumanSkin(
  radius: ((direction: number) => number) | ArrayLike<number>,
  growth?: { readonly terms: shapeHumanLimb.ITerms | undefined; value: number; readonly radial?: Float64Array },
  workspace: ReturnType<typeof prepareHumanTape> = prepareHumanTape(),
): number {
  const { XS, YS, DEQUE_X, DEQUE_Y, DEQUE_D } = workspace;
  const radial: Float64Array | undefined = growth?.radial;
  radial?.fill(0);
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
    if (radial) {
      const j: number = i + 1 === N ? 0 : i + 1;
      radial[i] = radial[i]! - (dx2 * COS[i]! + dy2 * SIN[i]!) / length;
      radial[j] = radial[j]! + (dx2 * COS[j]! + dy2 * SIN[j]!) / length;
    }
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
  radial?.fill(0);
  // Polar order puts the middle of a flat starting wall between its
  // ends. Seed the hull with those ends and the first ray off the wall
  // so both the lift and radial derivatives keep their angular indices.
  let third = 2;
  let initialTurn = 0;
  for (; third < N; ++third) {
    initialTurn = cross(XS[0]!, YS[0]!, XS[third - 1]!, YS[third - 1]!, XS[third]!, YS[third]!);
    if (initialTurn !== 0) break;
  }
  if (third === N) {
    const points: [number, number][] = new Array(N);
    for (let i: number = 0; i < N; ++i) points[i] = [XS[i]!, YS[i]!];
    return tapeHumanPoints(points);
  }
  let bot: number = N;
  let top: number = N + 3;
  const first = initialTurn > 0 ? 0 : third - 1;
  const second = initialTurn > 0 ? third - 1 : 0;
  if (marks || radial) {
    DEQUE_D[top] = third;
    DEQUE_D[bot] = third;
    DEQUE_D[bot + 1] = first;
    DEQUE_D[bot + 2] = second;
  }
  DEQUE_X[bot + 1] = XS[first]!;
  DEQUE_Y[bot + 1] = YS[first]!;
  DEQUE_X[bot + 2] = XS[second]!;
  DEQUE_Y[bot + 2] = YS[second]!;
  DEQUE_X[bot] = XS[third]!;
  DEQUE_Y[bot] = YS[third]!;
  DEQUE_X[top] = XS[third]!;
  DEQUE_Y[top] = YS[third]!;
  for (let i: number = third + 1; i < N; ++i) {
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
    if (marks || radial) {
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
    if (radial) {
      const j: number = DEQUE_D[idx]!;
      const i: number = DEQUE_D[bot + k - 1]!;
      radial[i] = radial[i]! - (dx * COS[i]! + dy * SIN[i]!) / length;
      radial[j] = radial[j]! + (dx * COS[j]! + dy * SIN[j]!) / length;
    }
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
