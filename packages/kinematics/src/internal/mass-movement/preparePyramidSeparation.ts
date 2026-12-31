import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryVector3,
  type AutoMovieGeometrySparseQuadratic,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILevelFrame } from "./ILevelFrame";
import { isLimitedContact } from "./isLimitedContact";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** The three force and three moment equations, interleaved in axis order. */
const ROWS: number = 6;

/** The full-accuracy primal residual required by the sparse solver, dimensionless. */
const RESIDUAL: number = 1e-9;

/** Reserve half the significant digits of that residual for the dual proof. */
const WIDTH: number = Math.sqrt(RESIDUAL);

const DIRECTIONS: readonly IAutoMovieVector3[] = Array.from(
  { length: FRICTION_EDGES },
  (_, i): IAutoMovieVector3 => {
    const angle: number = (2 * Math.PI * i) / FRICTION_EDGES;
    return {
      x: AutoMovieGeometryMath.cos(angle),
      y: 0,
      z: AutoMovieGeometryMath.sin(angle),
    };
  },
);

/**
 * Seek a separating wrench for an inscribed friction pyramid.
 *
 * The rays only propose a dual. The proof uses the actual scaled rows, including
 * their rounding and the solver's residual allowance. A failed proof leaves the
 * original solve and its choice of starting forces for the next load intact.
 */
export function preparePyramidSeparation(
  contacts: IBearingQuestion["contacts"],
): Separation | null {
  const rays: IAutoMovieVector3[] = [];
  for (const contact of contacts) {
    const { normal, friction, pull } = contact;
    if (
      normal === null || friction === null || friction <= 0 || friction === Infinity ||
      (pull ?? 0) !== 0 || isLimitedContact(contact)
    ) return null;
    const frame: ILevelFrame = prepareLevelFrame(normal);
    const polygon: IAutoMovieVector3[] = DIRECTIONS.map(({ x, z }) =>
      frame.leave({ x: friction * x, y: 1, z: friction * z }),
    );
    for (let k: number = 0; k < contact.corners.length; ++k)
      rays.push(...polygon);
  }
  // One or two points cannot span six independent wrench rows.
  if (rays.length <= 2 * FRICTION_EDGES) return null;
  return (matrix, bounds): boolean => {
    const demand: readonly number[] = bounds.slice(-ROWS);
    const prices: Float64Array | null = separate(matrix, demand, rays);
    return prices !== null && provesSeparation(matrix, demand, prices);
  };
}
type Separation = (
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
  bounds: readonly number[],
) => boolean;
type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

type Box = readonly [Range, Range, Range];

/**
 * First try to separate the demand in two rows. For coupled rows use
 * revised simplex, phase I. Signed artificial axes start with the whole
 * shortfall. Give each real column a positive price floor so the separating
 * plane has room for rounding. Price each entering column only once. A missed
 * pivot or a singular basis can only leave the proof undecided.
 */
function separate(
  { start, value }: AutoMovieGeometrySparseQuadratic.IMatrix,
  demand: readonly number[],
  rays: readonly IAutoMovieVector3[],
): Float64Array | null {
  const columns: Float64Array = new Float64Array(ROWS * rays.length);
  const floors: Float64Array = new Float64Array(rays.length);
  for (let j: number = 0; j < rays.length; ++j) {
    const { x, y, z } = rays[j]!;
    const first: number = 3 * Math.floor(j / FRICTION_EDGES);
    const a: number = start[first + 1]! - ROWS;
    const b: number = start[first + 2]! - ROWS;
    const c: number = start[first + 3]! - ROWS;
    for (let i: number = 0; i < ROWS; ++i)
      columns[ROWS * j +
        i] =
        x * value[a +
        i]! + y * value[b +
        i]! + z * value[c +
        i]!;
    floors[j] = 2 * WIDTH * (Math.abs(x) + Math.abs(y) + Math.abs(z));
  }
  const pair: Float64Array | null = separatePair(columns, demand);
  if (pair !== null) return pair;
  const inverse: Float64Array = new Float64Array(ROWS * ROWS);
  const shares: Float64Array = new Float64Array(ROWS);
  const cost: Float64Array = new Float64Array(ROWS).fill(-1);
  const prices: Float64Array = new Float64Array(ROWS);
  const step: Float64Array = new Float64Array(ROWS);
  const used: Uint8Array = new Uint8Array(rays.length);
  for (let i: number = 0; i < ROWS; ++i) {
    inverse[i * ROWS + i] = demand[i]! < 0 ? -1 : 1;
    shares[i] = Math.abs(demand[i]!);
  }
  for (;;) {
    prices.fill(0);
    let objective: number = 0;
    for (let i: number = 0; i < ROWS; ++i) {
      objective += cost[i]! * shares[i]!;
      for (let k: number = 0; k < ROWS; ++k)
        prices[k] = prices[k]! + cost[i]! * inverse[i * ROWS + k]!;
    }
    if (objective >= 0) return null;
    let entering: number = -1;
    let best: number = 0;
    for (let j: number = 0; j < rays.length; ++j) {
      if (used[j] === 1) continue;
      let gain: number = floors[j]!;
      for (let k: number = 0; k < ROWS; ++k)
        gain -= prices[k]! * columns[j * ROWS + k]!;
      if (gain > best) {
        best = gain;
        entering = j;
      }
    }
    if (entering < 0) return prices;
    let leaving: number = -1;
    let limit: number = Infinity;
    for (let i: number = 0; i < ROWS; ++i) {
      let delta: number = 0;
      for (let k: number = 0; k < ROWS; ++k)
        delta += inverse[i * ROWS + k]! * columns[entering * ROWS + k]!;
      step[i] = delta;
      if (delta > 0 && shares[i]! / delta < limit) {
        limit = shares[i]! / delta;
        leaving = i;
      }
    }
    if (leaving < 0) return null;
    const pivot: number = step[leaving]!;
    const row: number = leaving * ROWS;
    for (let k: number = 0; k < ROWS; ++k)
      inverse[row + k] = inverse[row + k]! / pivot;
    for (let i: number = 0; i < ROWS; ++i) {
      if (i === leaving) continue;
      shares[i] = shares[i]! - limit * step[i]!;
      for (let k: number = 0; k < ROWS; ++k)
        inverse[i * ROWS +
          k] =
          inverse[i * ROWS +
          k]! - step[i]! * inverse[row +
          k]!;
    }
    shares[leaving] = limit;
    cost[leaving] = floors[entering]!;
    used[entering] = 1;
  }
}

/**
 * Project each row along the largest demand component until the demand is zero.
 *
 * When all rays land strictly on one side, turn the plane halfway into
 * that gap. This avoids a degenerate basis for symmetric arrangements.
 * As with a simplex price, only the proof on the original rows can accept it.
 */
function separatePair(
  columns: Float64Array,
  demand: readonly number[],
): Float64Array | null {
  let axis: number = 0;
  for (let i: number = 1; i < ROWS; ++i)
    if (Math.abs(demand[i]!) > Math.abs(demand[axis]!)) axis = i;
  const pivot: number = demand[axis]!;
  if (pivot === 0) return null;
  let extent: number = 0;
  for (let j: number = axis; j < columns.length; j += ROWS)
    extent = Math.max(extent, Math.abs(columns[j]!));
  if (extent <= 0) return null;
  let best: number = 0;
  let row: number = -1;
  let side: number = 0;
  for (let i: number = 0; i < ROWS; ++i) {
    if (i === axis) continue;
    const slope: number = demand[i]! / pivot;
    let low: number = Infinity;
    let high: number = -Infinity;
    for (let j: number = 0; j < columns.length; j += ROWS) {
      const delta: number = columns[j + i]! - slope * columns[j + axis]!;
      low = Math.min(low, delta);
      high = Math.max(high, delta);
      if (low <= best && -high <= best) break;
    }
    if (Math.max(low, -high) > best) {
      best = Math.max(low, -high);
      row = i;
      side = low > 0 ? 1 : -1;
    }
  }
  if (row < 0) return null;
  const prices: Float64Array = new Float64Array(ROWS);
  prices[row] = side;
  prices[axis] =
    -(side *
    demand[row]!) / pivot - Math.sign(pivot) * best / (2 *
    extent);
  return prices;
}

const { addOutwardIntervals: add, multiplyOutwardIntervals: multiply, pointOutwardInterval: point } = AutoMovieGeometryOutwardIntervalOperations;
const { adjacentFloat64: adjacent } = AutoMovieGeometryMath;

/**
 * Write the scaled rows as E x = b, F x + s = 0 with s nonnegative.
 * For every perturbation of Eᵀy by at most WIDTH per coordinate, prove it
 * equals -Fᵀw with w nonnegative. Choosing the perturbation opposite x gives
 *
 *   -bᵀy + WIDTH |x|₁ <= (|y|₁ + |w|₁) R
 *
 * for maximum row error R. Bound the normalized residual by the solver
 * threshold plus roundoff times max(1, |b|∞) + |x|₁ + |s|₁. Substitute
 * |s|₁ <= |F|₁ |x|₁ + rows R and compare both coefficients strictly.
 *
 * @reference [Goulart and Chen, §2.6](https://arxiv.org/pdf/2405.12762)
 * @reference [Ogita, Rump and Oishi, §2](https://www.tuhh.de/ti3/paper/rump/OgRuOi05.pdf)
 */
function provesSeparation(
  { start, index, value, rows, columns }: AutoMovieGeometrySparseQuadratic.IMatrix,
  demand: readonly number[],
  prices: Float64Array,
): boolean {
  // Keep four-factor determinants in range. Decline tiny input factors too.
  const safe: number = Math.sqrt(Math.sqrt(Number.MAX_VALUE)) / ROWS;
  const inRange = (v: number): boolean =>
    v === 0 || (Math.abs(v) >= 1 / safe && Math.abs(v) <= safe);
  if (!prices.every((p) => Math.abs(p) <= safe) || !demand.every(inRange))
    return false;
  let largest: number = 1;
  for (const coefficient of value) {
    if (!inRange(coefficient)) return false;
    largest = Math.max(largest, Math.abs(coefficient));
  }
  // Ten Ruiz passes multiply the row and column scales, their product and
  // each coefficient. Count a product and sum per column and RHS, up to
  // five rounded operations per scaled norm entry, then roots and divisions.
  // With u = EPSILON / 2, n EPSILON bounds n u / (1 - n u) for n EPSILON < 1.
  // The largest coefficient bounds the dot error per unit |x|₁, and also
  // covers the unit factors of the RHS and slack. Retain the full solver
  // whenever roundoff alone could consume its residual budget.
  const operations: number = 4 * 10 +
    2 * (columns +
    1) +
    5 * (rows +
    columns) +
    8;
  const rounding: number = adjacent(
    operations * Number.EPSILON * largest,
    true,
  );
  const resolved = rounding < RESIDUAL;
  if (!resolved) return false;
  const residual: number = adjacent(
    RESIDUAL + adjacent((1 + RESIDUAL) * rounding, true),
    true,
  );
  let gap: number = 0;
  let weight: number = 0;
  let norm: number = 0;
  for (let i: number = 0; i < ROWS; ++i) {
    gap = adjacent(gap - adjacent(prices[i]! * demand[i]!, true), false);
    weight = adjacent(weight + Math.abs(prices[i]!), true);
  }
  if (gap <= 0) return false;
  for (let first: number = 0; first < columns; first += 3) {
    const parts: Range[] = [];
    for (let j: number = first; j < first + 3; ++j) {
      const boundary: number = start[j + 1]! - ROWS;
      if (boundary - start[j]! !== FRICTION_EDGES + 1) return false;
      let sum: number = 0;
      for (let k: number = start[j]!; k < boundary; ++k) {
        if (index[k] !== (first /
          3) * (FRICTION_EDGES +
          1) + k - start[j]!)
          return false;
        sum = adjacent(sum + Math.abs(value[k]!), true);
      }
      norm = Math.max(norm, sum);
      let part: Range = [-WIDTH, WIDTH];
      for (let k: number = 0; k < ROWS; ++k) {
        if (index[boundary + k] !== rows - ROWS + k) return false;
        part =
          add(part, multiply(point(prices[k]!), point(value[boundary + k]!)));
      }
      parts.push(part);
    }
    const bound: number | null = encloseWeights(value, start, first, [
      parts[0]!,
      parts[1]!,
      parts[2]!,
    ]);
    if (bound === null) return false;
    weight = adjacent(weight + bound, true);
  }
  const scale: number = Math.max(1, ...demand.map(Math.abs));
  const left: number = adjacent(1 - adjacent(rows * residual, true), false);
  const loss: number = adjacent(residual * weight, true);
  return adjacent(gap * left, false) > adjacent(loss * scale, true) &&
    adjacent(WIDTH * left, false) > adjacent(loss * adjacent(1 + norm, true), true);
}

/** Prove membership in a triangular sector of the cone of inward facet normals. */
function encloseWeights(
  values: readonly number[],
  start: readonly number[],
  first: number,
  target: Box,
): number | null {
  function inward(row: number): IAutoMovieVector3 {
    return {
      x: -values[start[first]! + row]!,
      y: -values[start[first + 1]! + row]!,
      z: -values[start[first + 2]! + row]!,
    };
  }
  const axis: IAutoMovieVector3 = inward(0);
  const middle: IAutoMovieVector3 = {
    x: (target[0][0] + target[0][1]) / 2,
    y: (target[1][0] + target[1][1]) / 2,
    z: (target[2][0] + target[2][1]) / 2,
  };
  // Select the sector by its two radial planes. Only the interval test decides.
  for (let i: number = 0; i < FRICTION_EDGES; ++i) {
    const a: IAutoMovieVector3 = inward(1 + i);
    const b: IAutoMovieVector3 = inward(1 + (i + 1) % FRICTION_EDGES);
    if (
      AutoMovieGeometryVector3.dot(middle, AutoMovieGeometryVector3.cross(a, axis)) < 0 ||
      AutoMovieGeometryVector3.dot(middle, AutoMovieGeometryVector3.cross(axis, b)) < 0
    )
      continue;
    const bound: number | null = sector(axis, a, b, target);
    if (bound !== null) return bound;
    break;
  }
  // A box about the axis straddles every radial sector.
  const third: number = Math.floor(FRICTION_EDGES / 3);
  return sector(inward(1), inward(1 + third), inward(1 + 2 * third), target);
}

/** Cramer's rule on a clockwise pair of facets about the inward normal. */
function sector(
  axis: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  target: Box,
): number | null {
  const box = ({ x, y, z }: IAutoMovieVector3): Box => [point(x), point(y), point(z)];
  const x: Box = box(axis);
  const y: Box = box(b);
  const z: Box = box(a);
  const divisor: number = determinant(x, y, z)[0];
  if (divisor <= 0) return null;
  let sum: number = 0;
  for (
    const [low, high] of
    [
      determinant(target, y, z),
      determinant(x, target, z),
      determinant(x, y, target),
    ]
  ) {
    // A multiplier larger than WIDTH / RESIDUAL alone exhausts the proof.
    if (low < 0 || high * RESIDUAL > divisor * WIDTH) return null;
    sum = adjacent(sum + adjacent(high / divisor, true), true);
  }
  return sum;
}

function determinant(a: Box, b: Box, c: Box): Range {
  let sum: Range = [0, 0];
  for (let i: number = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const k: number = (i + 2) % 3;
    const low: Range = multiply(b[k]!, c[j]!);
    const area: Range = add(multiply(b[j]!, c[k]!), [-low[1], -low[0]]);
    sum = add(sum, multiply(a[i]!, area));
  }
  return sum;
}
