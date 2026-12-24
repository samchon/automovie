/** Coefficients kept for each vertex: `a00 a11 a22 a10 a20 a21 b0 b1 b2 c w`. */
const QUADRIC: number = 11;

/** Weight of a vertex's own place beside its planes, enough to rank collapses inside a flat part. */
const REGULARITY: number = 1e-7;

/** Bins over the exponent and the first four bits of the mantissa of a collapse's error. */
const BINS: number = 2048 + 512;

/**
 * Collapse edges of a triangle mesh onto their own ends while the surface stays within
 * an error.
 *
 * Quadric errors, normalized by weight, rank half-edge collapses that are taken in
 * passes. No vertex moves, so every kept vertex is one of the source. Vertices on an
 * open edge, or on one that more than two faces share, stay.
 *
 * The caller gives a welded mesh, so no positions are matched, and all quadrics are in
 * double precision. A collapse whose ends share more than the two neighbours across
 * their edge is refused, so that a closed surface stays closed with two faces on each
 * edge.
 *
 * @param positions Coordinate triples.
 * @param indices Vertex triples of the faces.
 * @param error Largest mean distance from the source's planes, in the unit of the positions.
 * @param kept Vertices that stay.
 * @returns Kept faces, in the source's vertices.
 * @reference meshoptimizer 67a14bf (MIT), `src/simplifier.cpp`, `meshopt_simplify` with
 *   `meshopt_SimplifyErrorAbsolute` and `meshopt_SimplifyLockBorder`.
 * @reference libigl fef4d6da, `include/igl/edge_collapse_is_valid.cpp`: the link
 *   condition, read for its method alone.
 */
export function reduceMesh(positions: ArrayLike<number>, indices: ArrayLike<number>, error: number, kept: readonly number[] = []): number[] {
  const count: number = positions.length / 3;
  let faces: number[] = Array.from(indices);
  const { xyz, extent } = rescale(positions);
  const limit: number = (error / extent) ** 2;
  const locked: Uint8Array = findOpenVertices(faces, count);
  for (const v of kept) locked[v] = 1;
  const quadrics: Float64Array = fillQuadrics(xyz, faces, count);

  const offsets: Uint32Array = new Uint32Array(count + 1);
  const neighbours: Uint32Array = new Uint32Array(2 * faces.length);
  const target: Uint32Array = new Uint32Array(count);
  const taken: Uint8Array = new Uint8Array(count);
  let reached: number = 0;
  for (; ;) {
    connect(faces, offsets, neighbours);
    const { from, to, errors } = rank(faces, locked, quadrics, xyz);
    const order: Uint32Array = sort(errors);
    for (let v: number = 0; v < count; ++v) target[v] = v;
    taken.fill(0);

    // A pass stops at the error that its last collapse would have if none got in another's way.
    const goal: number = faces.length / 3;
    let edges: number = Math.floor(goal / 2);
    let removed: number = 0;
    for (const at of order) {
      const cost: number = errors[at]!;
      if (cost > limit || removed >= goal) break;
      const bound: number = edges < order.length ? 1.5 * errors[order[edges]!]! : Infinity;
      if (cost > bound && cost > reached && removed > goal / 6) break;
      const a: number = from[at]!;
      const b: number = to[at]!;
      if (taken[a] || taken[b]) continue;
      if (pinches(a, b) || flips(a, b)) {
        ++edges;
        continue;
      }
      target[a] = b;
      taken[a] = 1;
      taken[b] = 1;
      removed += 2;
      reached = Math.max(reached, cost);
    }
    if (removed === 0) return faces;

    for (let v: number = 0; v < count; ++v)
      if (target[v] !== v)
        for (let k: number = 0; k < QUADRIC; ++k) quadrics[QUADRIC * target[v]! + k]! += quadrics[QUADRIC * v + k]!;
    const next: number[] = [];
    for (let i: number = 0; i < faces.length; i += 3) {
      const a: number = target[faces[i]!]!;
      const b: number = target[faces[i + 1]!]!;
      const c: number = target[faces[i + 2]!]!;
      if (a !== b && a !== c && b !== c) next.push(a, b, c);
    }
    faces = next;
  }

  /** Whether two edges, or the last two faces of a tetrahedron, would coincide once `from` stands on `to`. */
  function pinches(from: number, to: number): boolean {
    const around: Set<number> = ring(from);
    const beyond: Set<number> = ring(to);
    let shared: number = 0;
    for (const v of beyond) if (around.has(v)) ++shared;
    return shared !== 2 || around.size === 3 && beyond.size === 3;
  }

  /** The vertices that a vertex shares an edge with after the collapses taken so far. */
  function ring(v: number): Set<number> {
    const found: Set<number> = new Set();
    for (let i: number = 2 * offsets[v]!; i < 2 * offsets[v + 1]!; i += 2) {
      const a: number = target[neighbours[i]!]!;
      const b: number = target[neighbours[i + 1]!]!;
      if (a !== b) found.add(a).add(b);
    }
    return found;
  }

  /** Whether a face around `from` turns by more than about 75 degrees once it stands on `to`. */
  function flips(from: number, to: number): boolean {
    for (let i: number = offsets[from]!; i < offsets[from + 1]!; ++i) {
      const a: number = target[neighbours[2 * i]!]!;
      const b: number = target[neighbours[2 * i + 1]!]!;
      if (a === to || b === to || a === b) continue;
      const x: number = xyz[3 * a]!;
      const y: number = xyz[3 * a + 1]!;
      const z: number = xyz[3 * a + 2]!;
      const ux: number = xyz[3 * b]! - x;
      const uy: number = xyz[3 * b + 1]! - y;
      const uz: number = xyz[3 * b + 2]! - z;
      const vx: number = xyz[3 * from]! - x;
      const vy: number = xyz[3 * from + 1]! - y;
      const vz: number = xyz[3 * from + 2]! - z;
      const wx: number = xyz[3 * to]! - x;
      const wy: number = xyz[3 * to + 1]! - y;
      const wz: number = xyz[3 * to + 2]! - z;
      const px: number = uy * vz - uz * vy;
      const py: number = uz * vx - ux * vz;
      const pz: number = ux * vy - uy * vx;
      const qx: number = uy * wz - uz * wy;
      const qy: number = uz * wx - ux * wz;
      const qz: number = ux * wy - uy * wx;
      if (px * qx + py * qy + pz * qz <=
          0.25 * Math.sqrt((px * px + py * py + pz * pz) * (qx * qx + qy * qy + qz * qz))) return true;
    }
    return false;
  }
}

/** Bring the mesh into the unit cube, where the weights of the planes compare. */
function rescale(positions: ArrayLike<number>): { xyz: Float64Array; extent: number } {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, positions[i]!);
    high[i % 3] = Math.max(high[i % 3]!, positions[i]!);
  }
  const extent: number = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
  return { xyz: Float64Array.from(positions, (value, i) => (value - low[i % 3]!) / extent), extent };
}

/** Mark each vertex of an edge that does not run once each way. */
function findOpenVertices(faces: readonly number[], count: number): Uint8Array {
  const runs: Map<number, number> = new Map();
  const visit = (read: (a: number, b: number) => void): void => {
    for (let i: number = 0; i < faces.length; ++i) read(faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!);
  };
  visit((a, b) => runs.set(a * count + b, (runs.get(a * count + b) ?? 0) + 1));
  const open: Uint8Array = new Uint8Array(count);
  visit((a, b) => {
    if (runs.get(a * count + b) === 1 && runs.get(b * count + a) === 1) return;
    open[a] = 1;
    open[b] = 1;
  });
  return open;
}

/** Sum the planes of each vertex's faces, weighed by the root of their area so that the error scales with length. */
function fillQuadrics(xyz: Float64Array, faces: readonly number[], count: number): Float64Array {
  const quadrics: Float64Array = new Float64Array(QUADRIC * count);
  for (let i: number = 0; i < faces.length; i += 3) {
    const [a, b, c] = [3 * faces[i]!, 3 * faces[i + 1]!, 3 * faces[i + 2]!];
    const ux: number = xyz[b]! - xyz[a]!;
    const uy: number = xyz[b + 1]! - xyz[a + 1]!;
    const uz: number = xyz[b + 2]! - xyz[a + 2]!;
    const vx: number = xyz[c]! - xyz[a]!;
    const vy: number = xyz[c + 1]! - xyz[a + 1]!;
    const vz: number = xyz[c + 2]! - xyz[a + 2]!;
    let x: number = uy * vz - uz * vy;
    let y: number = uz * vx - ux * vz;
    let z: number = ux * vy - uy * vx;
    const area: number = Math.sqrt(x * x + y * y + z * z);
    if (area === 0) continue;
    x /= area;
    y /= area;
    z /= area;
    const d: number = -(x * xyz[a]! + y * xyz[a + 1]! + z * xyz[a + 2]!);
    const w: number = Math.sqrt(area);
    const plane: number[] = [x * x, y * y, z * z, x * y, x * z, y * z, x * d, y * d, z * d, d * d, 1];
    for (let corner: number = 0; corner < 3; ++corner)
      for (let k: number = 0; k < QUADRIC; ++k) quadrics[QUADRIC * faces[i + corner]! + k]! += w * plane[k]!;
  }
  for (let v: number = 0; v < count; ++v) {
    const [x, y, z] = [xyz[3 * v]!, xyz[3 * v + 1]!, xyz[3 * v + 2]!];
    const at: number = QUADRIC * v;
    const w: number = REGULARITY * quadrics[at + 10]!;
    const place: number[] = [1, 1, 1, 0, 0, 0, -x, -y, -z, x * x + y * y + z * z, 1];
    for (let k: number = 0; k < QUADRIC; ++k) quadrics[at + k]! += w * place[k]!;
  }
  return quadrics;
}

/** List, for each vertex, the two others of each of its faces. */
function connect(faces: readonly number[], offsets: Uint32Array, neighbours: Uint32Array): void {
  offsets.fill(0);
  for (const v of faces) ++offsets[v + 1]!;
  for (let v: number = 1; v < offsets.length; ++v) offsets[v]! += offsets[v - 1]!;
  const next: Uint32Array = offsets.slice();
  for (let i: number = 0; i < faces.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const at: number = next[faces[i + k]!]!++;
      neighbours[2 * at] = faces[i + (k + 1) % 3]!;
      neighbours[2 * at + 1] = faces[i + (k + 2) % 3]!;
    }
}

/** Take each edge once, in the direction that costs less. */
function rank(faces: readonly number[], locked: Uint8Array, quadrics: Float64Array, xyz: Float64Array): {
  from: number[]; to: number[]; errors: number[];
} {
  const from: number[] = [];
  const to: number[] = [];
  const errors: number[] = [];
  for (let i: number = 0; i < faces.length; ++i) {
    const a: number = faces[i]!;
    const b: number = faces[i % 3 === 2 ? i - 2 : i + 1]!;
    // Edges beside a vertex that stays may have no opposite, but two such ends never collapse.
    if ((locked[a] && locked[b]) || b > a) continue;
    const there: number = locked[a] ? Infinity : cost(quadrics, a, xyz, b);
    const back: number = locked[b] ? Infinity : cost(quadrics, b, xyz, a);
    const turned: boolean = back < there;
    from.push(turned ? b : a);
    to.push(turned ? a : b);
    errors.push(turned ? back : there);
  }
  return { from, to, errors };
}

/** Mean squared distance of one vertex's place from the planes that another one carries. */
function cost(quadrics: Float64Array, carrier: number, xyz: Float64Array, place: number): number {
  const at: number = QUADRIC * carrier;
  const w: number = quadrics[at + 10]!;
  if (w === 0) return 0;
  const [x, y, z] = [xyz[3 * place]!, xyz[3 * place + 1]!, xyz[3 * place + 2]!];
  const rx: number = quadrics[at]! * x + 2 * (quadrics[at + 6]! + quadrics[at + 3]! * y);
  const ry: number = quadrics[at + 1]! * y + 2 * (quadrics[at + 7]! + quadrics[at + 5]! * z);
  const rz: number = quadrics[at + 2]! * z + 2 * (quadrics[at + 8]! + quadrics[at + 4]! * x);
  return Math.abs(quadrics[at + 9]! + rx * x + ry * y + rz * z) / w;
}

/** Order the collapses by the leading bits of their errors, those of a bin as they were listed. */
function sort(errors: readonly number[]): Uint32Array {
  const bits: Uint32Array = new Uint32Array(Float32Array.from(errors).buffer);
  const starts: Uint32Array = new Uint32Array(BINS + 1);
  const key = (one: number): number => Math.min((one << 1) >>> 20, BINS - 1);
  for (const one of bits) ++starts[key(one) + 1]!;
  for (let i: number = 1; i <= BINS; ++i) starts[i]! += starts[i - 1]!;
  const order: Uint32Array = new Uint32Array(errors.length);
  for (const [i, one] of bits.entries()) order[starts[key(one)]!++] = i;
  return order;
}
