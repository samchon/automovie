import type { IGjkSimplex } from "./IGjkSimplex";

/**
 * Reduce a simplex to the fewest points whose hull holds its origin-nearest.
 *
 * The nearest point is read into `closest` and the simplex is cut in place
 * (Ericson 2005, 5.1.5 for a triangle, 5.1.6 for a tetrahedron). Returns
 * false, with the simplex unchanged, where a tetrahedron holds the origin.
 *
 * @param boundary Read the nearest face of a tetrahedron even where the
 *   origin lies inside it.
 */
export function reduceGjkSimplex(
  simplex: IGjkSimplex,
  boundary: boolean = false,
): boolean {
  const points: Float64Array = simplex.points;
  if (simplex.count === 2) {
    segment(simplex, points, 0, 1);
    cut(simplex);
    return true;
  }
  if (simplex.count === 3) {
    triangle(simplex, points, 0, 1, 2);
    cut(simplex);
    return true;
  }
  let found: boolean = false;
  let least: number = Infinity;
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  let bestCount: number = 0;
  for (let f: number = 0; f < 16; f += 4) {
    if (
      !boundary &&
      !outside(points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!, FACES[f + 3]!)
    )
      continue;
    triangle(simplex, points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!);
    const d: number =
      simplex.closestX * simplex.closestX +
      simplex.closestY * simplex.closestY +
      simplex.closestZ * simplex.closestZ;
    if (d < least) {
      least = d;
      found = true;
      bx = simplex.closestX;
      by = simplex.closestY;
      bz = simplex.closestZ;
      bestCount = simplex.keptCount;
      simplex.bestKept.set(simplex.kept);
      simplex.proof?.bestWeights.set(simplex.proof.weights);
    }
  }
  if (!found) return false;
  simplex.closestX = bx;
  simplex.closestY = by;
  simplex.closestZ = bz;
  simplex.keptCount = bestCount;
  simplex.kept.set(simplex.bestKept);
  simplex.proof?.weights.set(simplex.proof.bestWeights);
  cut(simplex);
  return true;
}

/**
 * A tetrahedron's faces, each followed by the slot opposite it.
 *
 * `[p, q, r, s]`, `[p, r, s, q]`, `[p, s, q, r]` and `[q, s, r, p]` of slots
 * 0 to 3.
 */
const FACES: Int8Array = new Int8Array([
  0, 1, 2, 3, 0, 2, 3, 1, 0, 3, 1, 2, 1, 3, 2, 0,
]);

/** Keep only the slots `kept` names, in its order. */
function cut(simplex: IGjkSimplex): void {
  const points: Float64Array = simplex.points;
  for (let i: number = 0; i < simplex.keptCount; ++i) {
    const from: number = 3 * simplex.kept[i]!;
    simplex.staged[3 * i] = points[from]!;
    simplex.staged[3 * i + 1] = points[from + 1]!;
    simplex.staged[3 * i + 2] = points[from + 2]!;
    simplex.stagedSources[i] = simplex.sources[simplex.kept[i]!];
    if (simplex.proof !== undefined)
      simplex.proof.staged[i] = simplex.proof.pairs[simplex.kept[i]!]!;
  }
  for (let i: number = 0; i < 3 * simplex.keptCount; ++i)
    points[i] = simplex.staged[i]!;
  for (let i: number = 0; i < simplex.keptCount; ++i) {
    simplex.sources[i] = simplex.stagedSources[i];
    if (simplex.proof !== undefined)
      simplex.proof.pairs[i] = simplex.proof.staged[i]!;
  }
  simplex.count = simplex.keptCount;
}

/** Read a segment's point nearest the origin and the endpoints that hold it. */
function segment(
  simplex: IGjkSimplex,
  points: Float64Array,
  p: number,
  q: number,
): void {
  const px: number = points[3 * p]!;
  const py: number = points[3 * p + 1]!;
  const pz: number = points[3 * p + 2]!;
  const pqx: number = points[3 * q]! - px;
  const pqy: number = points[3 * q + 1]! - py;
  const pqz: number = points[3 * q + 2]! - pz;
  const length: number = pqx * pqx + pqy * pqy + pqz * pqz;
  const t: number =
    length > 0
      ? Math.min(1, Math.max(0, -(px * pqx + py * pqy + pz * pqz) / length))
      : 0;
  if (t <= 0) {
    simplex.kept[0] = p;
    simplex.keptCount = 1;
  } else if (t >= 1) {
    simplex.kept[0] = q;
    simplex.keptCount = 1;
  } else {
    simplex.kept[0] = p;
    simplex.kept[1] = q;
    edgeWeights(simplex, t);
    simplex.keptCount = 2;
  }
  simplex.closestX = px + pqx * t;
  simplex.closestY = py + pqy * t;
  simplex.closestZ = pz + pqz * t;
}

/**
 * Read a triangle's point nearest the origin and its feature's vertices.
 *
 * Uses the Voronoi regions of Ericson 2005, `ClosestPtPointTriangle`, with the
 * point at the origin.
 */
function triangle(
  simplex: IGjkSimplex,
  points: Float64Array,
  a: number,
  b: number,
  c: number,
): void {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const bx: number = points[3 * b]!;
  const by: number = points[3 * b + 1]!;
  const bz: number = points[3 * b + 2]!;
  const cx: number = points[3 * c]!;
  const cy: number = points[3 * c + 1]!;
  const cz: number = points[3 * c + 2]!;
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const d1: number = -(abx * ax + aby * ay + abz * az);
  const d2: number = -(acx * ax + acy * ay + acz * az);
  if (d1 <= 0 && d2 <= 0) return vertex(simplex, a, ax, ay, az);
  const d3: number = -(abx * bx + aby * by + abz * bz);
  const d4: number = -(acx * bx + acy * by + acz * bz);
  if (d3 >= 0 && d4 <= d3) return vertex(simplex, b, bx, by, bz);
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const s: number = d1 / (d1 - d3);
    return edge(simplex, a, b, s, ax + abx * s, ay + aby * s, az + abz * s);
  }
  const d5: number = -(abx * cx + aby * cy + abz * cz);
  const d6: number = -(acx * cx + acy * cy + acz * cz);
  if (d6 >= 0 && d5 <= d6) return vertex(simplex, c, cx, cy, cz);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const s: number = d2 / (d2 - d6);
    return edge(simplex, a, c, s, ax + acx * s, ay + acy * s, az + acz * s);
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const s: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return edge(
      simplex,
      b,
      c,
      s,
      bx + (cx - bx) * s,
      by + (cy - by) * s,
      bz + (cz - bz) * s,
    );
  }
  const sum: number = va + vb + vc;
  if (Math.abs(sum) <= 0) {
    // A triangle of no area: the nearest of its three edges, the first where
    // no distance compares (a NaN coordinate).
    let least: number = Infinity;
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    let first: number = a;
    let second: number = a;
    let count: number = 0;
    let weight: number = 0;
    for (const [p, q] of [
      [a, b],
      [b, c],
      [a, c],
    ] as const) {
      segment(simplex, points, p, q);
      const d: number =
        simplex.closestX * simplex.closestX +
        simplex.closestY * simplex.closestY +
        simplex.closestZ * simplex.closestZ;
      if (d < least) {
        least = d;
        nx = simplex.closestX;
        ny = simplex.closestY;
        nz = simplex.closestZ;
        first = simplex.kept[0]!;
        second = simplex.kept[1]!;
        count = simplex.keptCount;
        weight = simplex.proof?.weights[1] ?? 0;
      }
    }
    if (count === 0) return segment(simplex, points, a, b);
    simplex.closestX = nx;
    simplex.closestY = ny;
    simplex.closestZ = nz;
    simplex.kept[0] = first;
    simplex.kept[1] = second;
    edgeWeights(simplex, weight);
    simplex.keptCount = count;
    return;
  }
  const v: number = vb / sum;
  const w: number = vc / sum;
  simplex.closestX = ax + (abx * v + acx * w);
  simplex.closestY = ay + (aby * v + acy * w);
  simplex.closestZ = az + (abz * v + acz * w);
  simplex.kept[0] = a;
  simplex.kept[1] = b;
  simplex.kept[2] = c;
  if (simplex.proof !== undefined) {
    simplex.proof.weights[0] = 1 - v - w;
    simplex.proof.weights[1] = v;
    simplex.proof.weights[2] = w;
  }
  simplex.keptCount = 3;
}

/** Set the nearest point at one vertex. */
function vertex(
  simplex: IGjkSimplex,
  i: number,
  x: number,
  y: number,
  z: number,
): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.keptCount = 1;
}

/** Set the nearest point on one edge. */
function edge(
  simplex: IGjkSimplex,
  i: number,
  j: number,
  weight: number,
  x: number,
  y: number,
  z: number,
): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.kept[1] = j;
  edgeWeights(simplex, weight);
  simplex.keptCount = 2;
}

/** Write an edge's barycentric proof weights, when proof is kept. */
function edgeWeights(simplex: IGjkSimplex, weight: number): void {
  if (simplex.proof === undefined) return;
  simplex.proof.weights[0] = 1 - weight;
  simplex.proof.weights[1] = weight;
}

/**
 * Whether the origin lies outside face `abc`, away from the fourth vertex `d`.
 *
 * A face of a flat tetrahedron counts as outside, so its nearest point is
 * still read (Ericson 2005, `PointOutsideOfPlane`).
 */
function outside(
  points: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
): boolean {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const ux: number = points[3 * b]! - ax;
  const uy: number = points[3 * b + 1]! - ay;
  const uz: number = points[3 * b + 2]! - az;
  const wx: number = points[3 * c]! - ax;
  const wy: number = points[3 * c + 1]! - ay;
  const wz: number = points[3 * c + 2]! - az;
  const nx: number = uy * wz - uz * wy;
  const ny: number = uz * wx - ux * wz;
  const nz: number = ux * wy - uy * wx;
  const origin: number = -(ax * nx + ay * ny + az * nz);
  const fourth: number =
    (points[3 * d]! - ax) * nx +
    (points[3 * d + 1]! - ay) * ny +
    (points[3 * d + 2]! - az) * nz;
  return fourth === 0 || origin * fourth < 0;
}
