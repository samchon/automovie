import type { IHumanHarmonicField } from "./IHumanHarmonicField";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";

/**
 * Prepare the skin's harmonic extension once for all scalar channels.
 *
 * The mouth lining and the outer lid skin use the same discrete Dirichlet
 * problem. Compare PMP 1c0820b1, harmonic_parameterization and laplace_matrix
 * with clamping. Here the fixed values are skin shares on the actual boundary
 * instead of texture coordinates on a circle. Sum the two half cotangents
 * before dropping a negative edge so the solution stays inside the boundary
 * range. Solve (D - W_ff) x = W_fb b by diagonally preconditioned conjugate
 * gradients, as in the original mouth lining solve.
 *
 * @param positions Rest positions in metres.
 * @param indices Triangle vertex indices.
 * @param coincident First vertex at each weld position.
 * @param free One on the canonical vertices to solve.
 * @param fixed Driven copy of a welded boundary vertex, when distinct.
 * @returns The operator or null when no free vertex has a positive edge.
 */
export function prepareHumanHarmonicField(
  positions: readonly number[],
  indices: readonly number[],
  coincident: Int32Array,
  free: Uint8Array,
  fixed?: ReadonlyMap<number, number>,
  profile?: IHumanHarmonicProfile,
): IHumanHarmonicField | null {
  const vertexCount: number = positions.length / 3;
  // Flat open-addressed edge table preserving exact insertion order without
  // Map boxing overhead across triangle scans.
  let eCap: number = 256;
  let eMask: number = eCap - 1;
  let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
  let eArrCap: number = 128;
  let edgeA: Int32Array = new Int32Array(eArrCap);
  let edgeB: Int32Array = new Int32Array(eArrCap);
  let edgeW: Float64Array = new Float64Array(eArrCap);
  let edgeTotal: number = 0;

  function hashEdge(a: number, b: number): number {
    return Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b);
  }
  function growEdges(): void {
    const next: number = eArrCap * 2;
    const na: Int32Array = new Int32Array(next);
    na.set(edgeA);
    edgeA = na;
    const nb: Int32Array = new Int32Array(next);
    nb.set(edgeB);
    edgeB = nb;
    const nw: Float64Array = new Float64Array(next);
    nw.set(edgeW);
    edgeW = nw;
    eArrCap = next;
  }
  function rehashEdges(): void {
    eCap <<= 1;
    eMask = eCap - 1;
    eSlots = new Int32Array(eCap).fill(-1);
    for (let id: number = 0; id < edgeTotal; ++id) {
      let slot: number = hashEdge(edgeA[id]!, edgeB[id]!) & eMask;
      while (eSlots[slot] !== -1) slot = (slot + 1) & eMask;
      eSlots[slot] = id;
    }
  }
  function corner(o: number, a: number, b: number): number {
    const o3: number = 3 * o;
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const ox: number = positions[o3]!;
    const oy: number = positions[o3 + 1]!;
    const oz: number = positions[o3 + 2]!;
    const ux: number = positions[a3]! - ox;
    const uy: number = positions[a3 + 1]! - oy;
    const uz: number = positions[a3 + 2]! - oz;
    const vx: number = positions[b3]! - ox;
    const vy: number = positions[b3 + 1]! - oy;
    const vz: number = positions[b3 + 2]! - oz;
    const cross: number = Math.hypot(
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    );
    return cross > 0 ? (ux * vx + uy * vy + uz * vz) / cross : 0;
  }
  function add(a: number, b: number, w: number): void {
    const lo: number = a < b ? a : b;
    const hi: number = a < b ? b : a;
    if (edgeTotal * 2 >= eCap) rehashEdges();
    let slot: number = hashEdge(lo, hi) & eMask;
    for (;;) {
      const id: number = eSlots[slot]!;
      if (id === -1) {
        const nid: number = edgeTotal++;
        if (nid >= eArrCap) growEdges();
        edgeA[nid] = lo;
        edgeB[nid] = hi;
        edgeW[nid] = w;
        eSlots[slot] = nid;
        return;
      }
      if (edgeA[id] === lo && edgeB[id] === hi) {
        edgeW[id] = edgeW[id]! + w;
        return;
      }
      slot = (slot + 1) & eMask;
    }
  }
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    const na: number = coincident[a]!;
    const nb: number = coincident[b]!;
    const nc: number = coincident[c]!;
    if (na === nb || nb === nc || nc === na) continue;
    if (free[nb] || free[nc]) add(nb, nc, 0.5 * corner(a, b, c));
    if (free[nc] || free[na]) add(nc, na, 0.5 * corner(b, c, a));
    if (free[na] || free[nb]) add(na, nb, 0.5 * corner(c, a, b));
  }
  eSlots = new Int32Array(0);

  // Assign unknowns and count interior vs boundary adjacencies in exact edge insertion order.
  const unknown: Int32Array = new Int32Array(vertexCount).fill(-1);
  const nodes: number[] = [];
  const degreeList: number[] = [];
  const freeCountList: number[] = [];
  const boundCountList: number[] = [];
  function registerEndpoint(node: number, otherFree: boolean, w: number): void {
    if (free[node] === 0) return;
    if (unknown[node] === -1) {
      unknown[node] = nodes.length;
      nodes.push(node);
      degreeList.push(0);
      freeCountList.push(0);
      boundCountList.push(0);
    }
    const i: number = unknown[node]!;
    degreeList[i] = degreeList[i]! + w;
    if (otherFree) freeCountList[i] = freeCountList[i]! + 1;
    else boundCountList[i] = boundCountList[i]! + 1;
  }
  for (let id: number = 0; id < edgeTotal; ++id) {
    const w: number = edgeW[id]!;
    if (w <= 0) continue;
    const a: number = edgeA[id]!;
    const b: number = edgeB[id]!;
    registerEndpoint(a, free[b] === 1, w);
    registerEndpoint(b, free[a] === 1, w);
  }
  const n: number = nodes.length;
  if (n === 0) return null;
  const degree: Float64Array = Float64Array.from(degreeList);
  const freeOffsets: Int32Array = new Int32Array(n + 1);
  const boundOffsets: Int32Array = new Int32Array(n + 1);
  for (let i: number = 0; i < n; ++i) {
    freeOffsets[i + 1] = freeOffsets[i]! + freeCountList[i]!;
    boundOffsets[i + 1] = boundOffsets[i]! + boundCountList[i]!;
  }
  const totalFreeEdges: number = freeOffsets[n]!;
  const totalBoundEdges: number = boundOffsets[n]!;
  if (profile !== undefined) {
    profile.patches += 1;
    profile.unknowns += n;
    profile.edges += totalFreeEdges + totalBoundEdges;
  }
  // Split interior CSR (used in every CG iteration without branch checks) from
  // boundary CSR (used only when assembling RHS vectors).
  const freeNeighbour: Int32Array = new Int32Array(totalFreeEdges);
  const freeWeight: Float64Array = new Float64Array(totalFreeEdges);
  const boundVertex: Int32Array = new Int32Array(totalBoundEdges);
  const boundWeight: Float64Array = new Float64Array(totalBoundEdges);
  const freeCursor: Int32Array = freeOffsets.slice(0, n);
  const boundCursor: Int32Array = boundOffsets.slice(0, n);
  function put(i: number, j: number, w: number): void {
    if (free[j] === 1) {
      const pos: number = freeCursor[i]!;
      freeNeighbour[pos] = unknown[j]!;
      freeWeight[pos] = w;
      freeCursor[i] = pos + 1;
    } else {
      const pos: number = boundCursor[i]!;
      boundVertex[pos] = fixed?.get(j) ?? j;
      boundWeight[pos] = w;
      boundCursor[i] = pos + 1;
    }
  }
  for (let id: number = 0; id < edgeTotal; ++id) {
    const w: number = edgeW[id]!;
    if (w <= 0) continue;
    const a: number = edgeA[id]!;
    const b: number = edgeB[id]!;
    if (free[a] === 1) put(unknown[a]!, b, w);
    if (free[b] === 1) put(unknown[b]!, a, w);
  }

  function boundary(
    visit: (i: number, vertex: number, weight: number) => void,
  ): void {
    for (let i: number = 0; i < n; ++i) {
      const end: number = boundOffsets[i + 1]!;
      for (let e: number = boundOffsets[i]!; e < end; ++e)
        visit(i, boundVertex[e]!, boundWeight[e]!);
    }
  }
  // Reusable internal CG scratch buffers per prepared field; each `solve()`
  // still returns a fresh `x` so callers holding multiple solutions never alias.
  const r: Float64Array = new Float64Array(n);
  const z: Float64Array = new Float64Array(n);
  const p: Float64Array = new Float64Array(n);
  const q: Float64Array = new Float64Array(n);

  function solve(rhs: Float64Array): Float64Array {
    if (profile !== undefined) profile.solves += 1;
    const x: Float64Array = new Float64Array(n);
    r.set(rhs);
    let scale: number = 0;
    let rz: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const ri: number = r[i]!;
      const zi: number = ri / degree[i]!;
      z[i] = zi;
      p[i] = zi;
      scale += ri * ri;
      rz += ri * zi;
    }
    const tolerance: number = 1e-12 * scale;
    let iterations: number = 0;
    for (let iteration: number = 0; iteration < n; ++iteration) {
      iterations = iteration + 1;
      // Fused SpMV `q = A p` and inner product `p . q` over interior-only CSR.
      let pq: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const pi: number = p[i]!;
        let s: number = degree[i]! * pi;
        const end: number = freeOffsets[i + 1]!;
        for (let e: number = freeOffsets[i]!; e < end; ++e)
          s -= freeWeight[e]! * p[freeNeighbour[e]!]!;
        q[i] = s;
        pq += pi * s;
      }
      if (!(pq > 0)) break;
      const alpha: number = rz / pq;
      let rr: number = 0;
      let next: number = 0;
      for (let i: number = 0; i < n; ++i) {
        x[i] = x[i]! + alpha * p[i]!;
        const ri: number = r[i]! - alpha * q[i]!;
        r[i] = ri;
        const zi: number = ri / degree[i]!;
        z[i] = zi;
        rr += ri * ri;
        next += ri * zi;
      }
      if (rr <= tolerance) break;
      const beta: number = next / rz;
      rz = next;
      for (let i: number = 0; i < n; ++i) p[i] = z[i]! + beta * p[i]!;
    }
    if (profile !== undefined) profile.iterations += iterations;
    return x;
  }
  return { unknown, nodes, boundary, solve };
}
