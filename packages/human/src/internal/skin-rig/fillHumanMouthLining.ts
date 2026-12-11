import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

/**
 * Fill the mouth's free lining with the harmonic field of its bounds
 * (generalization.md, Mouth).
 *
 * The lining between the fornices (`prepareHumanMouthLiningBinding`) takes, joint by
 * joint, the discrete harmonic function on the skin whose values on the
 * neighbouring vertices, the lips' rims and the mucosa bound to the bone, are
 * their own: the Laplace equation with cotangent edge weights, each clamped at
 * zero so every share stays within its bounds' range, solved by conjugate
 * gradients with a diagonal preconditioner. Seam copies on one 10-micrometre
 * grid point are one node. No edge crosses the lips' slit, so the field jumps
 * there as the rims do and closes round the commissures as a cut's harmonic
 * field does at its tips. MetaHuman's lining reads so: its inner lips and
 * vestibules keep their lip's share, and its cheeks and throat pass from the
 * head's to the jaw's across the occlusal plane.
 *
 * Each free node keeps its four largest joints, normalized; a node with no
 * edge keeps its own weights.
 */
export function fillHumanMouthLining(input: {
  /** Vertex positions, metres. */
  positions: readonly number[];
  indices: readonly number[];
  /** `[owner, station, phase]` per vertex. */
  coordinates: readonly number[];
  owners: readonly string[];
  /** Each vertex's first vertex on its 10-micrometre grid point. */
  coincident: Int32Array;
  /** The mouth, millimetres. */
  mouth: IAutoMovieHumanOralAnatomy;
  boneIndices: number[];
  weights: number[];
}): void {
  const { positions, indices, coordinates, owners, coincident, mouth } = input;
  const { boneIndices, weights } = input;
  const vertexCount: number = positions.length / 3;
  const lining: Uint8Array = new Uint8Array(owners.length);
  owners.forEach((name: string, oi: number): void => {
    if (HUMAN_MOUTH_LINING_OWNERS.has(name)) lining[oi] = 1;
  });

  // A node is free when every copy on it is free lining.
  const binding = prepareHumanMouthLiningBinding(mouth);
  const free: Uint8Array = new Uint8Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v)
    if (coincident[v] === v) free[v] = 1;
  for (let v: number = 0; v < vertexCount; ++v) {
    const node: number = coincident[v]!;
    if (free[node] === 0) continue;
    if (
      lining[coordinates[3 * v]!] === 0 ||
      binding([
        positions[3 * v]! * 1000,
        positions[3 * v + 1]! * 1000,
        positions[3 * v + 2]! * 1000,
      ]).bound
    )
      free[node] = 0;
  }

  // Cotangent weights of the edges touching a free node, summed per edge.
  const edges: Map<number, number> = new Map();
  const corner = (o: number, a: number, b: number): number => {
    const ux: number = positions[3 * a]! - positions[3 * o]!;
    const uy: number = positions[3 * a + 1]! - positions[3 * o + 1]!;
    const uz: number = positions[3 * a + 2]! - positions[3 * o + 2]!;
    const vx: number = positions[3 * b]! - positions[3 * o]!;
    const vy: number = positions[3 * b + 1]! - positions[3 * o + 1]!;
    const vz: number = positions[3 * b + 2]! - positions[3 * o + 2]!;
    const cross: number = Math.hypot(
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    );
    return cross > 0 ? (ux * vx + uy * vy + uz * vz) / cross : 0;
  };
  const add = (a: number, b: number, w: number): void => {
    const key: number = a < b ? a * vertexCount + b : b * vertexCount + a;
    edges.set(key, (edges.get(key) ?? 0) + w);
  };
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    const na: number = coincident[a]!;
    const nb: number = coincident[b]!;
    const nc: number = coincident[c]!;
    if (na === nb || nb === nc || nc === na) continue;
    if (free[na] === 0 && free[nb] === 0 && free[nc] === 0) continue;
    add(nb, nc, 0.5 * corner(a, b, c));
    add(nc, na, 0.5 * corner(b, c, a));
    add(na, nb, 0.5 * corner(c, a, b));
  }

  // The free nodes' unknowns, their degrees and their free neighbours.
  const unknown: Int32Array = new Int32Array(vertexCount).fill(-1);
  const nodes: number[] = [];
  const degree: number[] = [];
  const count: number[] = [];
  for (const [key, w] of edges) {
    if (w <= 0) continue;
    for (const node of [Math.floor(key / vertexCount), key % vertexCount]) {
      if (free[node] === 0) continue;
      if (unknown[node] === -1) {
        unknown[node] = nodes.length;
        nodes.push(node);
        degree.push(0);
        count.push(0);
      }
      const i: number = unknown[node]!;
      degree[i] = degree[i]! + w;
      count[i] = count[i]! + 1;
    }
  }
  const n: number = nodes.length;
  if (n === 0) return;
  const offsets: Int32Array = new Int32Array(n + 1);
  for (let i: number = 0; i < n; ++i) offsets[i + 1] = offsets[i]! + count[i]!;
  // A free neighbour by its unknown; a bound one by its node, as -1 - node.
  const neighbour: Int32Array = new Int32Array(offsets[n]!);
  const weight: Float64Array = new Float64Array(offsets[n]!);
  const cursor: Int32Array = offsets.slice(0, n);
  const put = (i: number, j: number, w: number): void => {
    neighbour[cursor[i]!] = free[j] === 1 ? unknown[j]! : -1 - j;
    weight[cursor[i]!] = w;
    cursor[i] = cursor[i]! + 1;
  };
  for (const [key, w] of edges) {
    if (w <= 0) continue;
    const a: number = Math.floor(key / vertexCount);
    const b: number = key % vertexCount;
    if (free[a] === 1) put(unknown[a]!, b, w);
    if (free[b] === 1) put(unknown[b]!, a, w);
  }

  // The joints on the bounds by their mass there, and each one's pull on its
  // free neighbours.
  const mass: Map<number, Float64Array> = new Map();
  for (let i: number = 0; i < n; ++i)
    for (let e: number = offsets[i]!; e < offsets[i + 1]!; ++e) {
      if (neighbour[e]! >= 0) continue;
      const node: number = -1 - neighbour[e]!;
      for (let k: number = 0; k < 4; ++k) {
        const share: number = weights[4 * node + k]!;
        if (!(share > 0)) continue;
        const joint: number = boneIndices[4 * node + k]!;
        let rhs: Float64Array | undefined = mass.get(joint);
        if (rhs === undefined) mass.set(joint, (rhs = new Float64Array(n)));
        rhs[i] = rhs[i]! + weight[e]! * share;
      }
    }
  const total = (rhs: Float64Array): number => rhs.reduce((a, b) => a + b, 0);
  const joints: number[] = [...mass.keys()].sort(
    (a: number, b: number): number =>
      total(mass.get(b)!) - total(mass.get(a)!) || a - b,
  );
  if (joints.length === 0) return;

  // Solve (D - W_ff) x = W_fb b for every joint but the heaviest, which takes
  // the rest: the field of shares summing to one sums to one.
  const apply = (p: Float64Array, out: Float64Array): void => {
    for (let i: number = 0; i < n; ++i) {
      let s: number = degree[i]! * p[i]!;
      for (let e: number = offsets[i]!; e < offsets[i + 1]!; ++e) {
        const j: number = neighbour[e]!;
        if (j >= 0) s -= weight[e]! * p[j]!;
      }
      out[i] = s;
    }
  };
  const solve = (rhs: Float64Array): Float64Array => {
    const x: Float64Array = new Float64Array(n);
    const r: Float64Array = rhs.slice();
    const z: Float64Array = new Float64Array(n);
    let scale: number = 0;
    let rz: number = 0;
    for (let i: number = 0; i < n; ++i) {
      z[i] = r[i]! / degree[i]!;
      scale += r[i]! * r[i]!;
      rz += r[i]! * z[i]!;
    }
    const p: Float64Array = z.slice();
    const q: Float64Array = new Float64Array(n);
    const tolerance: number = 1e-12 * scale;
    for (let iteration: number = 0; iteration < n; ++iteration) {
      apply(p, q);
      let pq: number = 0;
      for (let i: number = 0; i < n; ++i) pq += p[i]! * q[i]!;
      if (!(pq > 0)) break;
      const alpha: number = rz / pq;
      let rr: number = 0;
      let next: number = 0;
      for (let i: number = 0; i < n; ++i) {
        x[i] = x[i]! + alpha * p[i]!;
        r[i] = r[i]! - alpha * q[i]!;
        z[i] = r[i]! / degree[i]!;
        rr += r[i]! * r[i]!;
        next += r[i]! * z[i]!;
      }
      if (rr <= tolerance) break;
      const beta: number = next / rz;
      rz = next;
      for (let i: number = 0; i < n; ++i) p[i] = z[i]! + beta * p[i]!;
    }
    return x;
  };
  const fields: Float64Array[] = joints.map(
    (joint: number, k: number): Float64Array =>
      k === 0 ? new Float64Array(n) : solve(mass.get(joint)!),
  );
  for (let i: number = 0; i < n; ++i) {
    let rest: number = 1;
    for (let k: number = 1; k < joints.length; ++k) rest -= fields[k]![i]!;
    fields[0]![i] = rest;
  }

  // Each free node's four largest joints, normalized, on every copy.
  const solvedJoint: Int32Array = new Int32Array(4 * n);
  const solvedShare: Float64Array = new Float64Array(4 * n);
  const solved: Uint8Array = new Uint8Array(n);
  const top: [number, number][] = [];
  for (let i: number = 0; i < n; ++i) {
    top.length = 0;
    joints.forEach((joint: number, k: number): void => {
      const w: number = fields[k]![i]!;
      if (w > 0) top.push([joint, w]);
    });
    top.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    let sum: number = 0;
    for (let k: number = 0; k < 4 && k < top.length; ++k) sum += top[k]![1];
    if (!(sum > 0)) continue;
    solved[i] = 1;
    for (let k: number = 0; k < 4; ++k) {
      solvedJoint[4 * i + k] = k < top.length ? top[k]![0] : top[0]![0];
      solvedShare[4 * i + k] = k < top.length ? top[k]![1] / sum : 0;
    }
  }
  for (let v: number = 0; v < vertexCount; ++v) {
    const i: number = unknown[coincident[v]!]!;
    if (i === -1 || solved[i] === 0) continue;
    for (let k: number = 0; k < 4; ++k) {
      boneIndices[4 * v + k] = solvedJoint[4 * i + k]!;
      weights[4 * v + k] = solvedShare[4 * i + k]!;
    }
  }
}
