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
  const observe: ReturnType<NonNullable<IHumanHarmonicProfile["onPatch"]>> | undefined =
    profile?.onPatch?.(indices.length / 3);
  let anyFree: boolean = false;
  for (let i: number = 0; i < free.length; ++i) {
    if (free[i] !== 0) {
      anyFree = true;
      break;
    }
  }
  if (!anyFree) return null;
  const corner: typeof cotangent = observe === undefined
    ? cotangent
    : (o: number, a: number, b: number): number => {
        observe(o, a, b);
        return cotangent(o, a, b);
      };
  function cotangent(o: number, a: number, b: number): number {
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
  // Reusable internal CG scratch buffers per prepared field; each `solve()` /
  // `solve3()` returns fresh `x` arrays so callers holding multiple solutions never alias.
  const r: Float64Array = new Float64Array(n);
  const z: Float64Array = new Float64Array(n);
  const p: Float64Array = new Float64Array(n);
  const q: Float64Array = new Float64Array(n);
  let r1: Float64Array | null = null;
  let z1: Float64Array | null = null;
  let p1: Float64Array | null = null;
  let q1: Float64Array | null = null;
  let r2: Float64Array | null = null;
  let z2: Float64Array | null = null;
  let p2: Float64Array | null = null;
  let q2: Float64Array | null = null;
  // Interleaved 3-channel search direction `[p0[i], p1[i], p2[i]]` and pre-multiplied
  // `3 * freeNeighbour[e]` indices so 3-channel SpMV loads one cache line per edge.
  let p3: Float64Array | null = null;
  let freeNeighbour3: Int32Array | null = null;
  const pairPq: Float64Array = new Float64Array(2);

  function spmv1(pk: Float64Array, qk: Float64Array): number {
    let pq: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const pi: number = pk[i]!;
      let s: number = degree[i]! * pi;
      const end: number = freeOffsets[i + 1]!;
      for (let e: number = freeOffsets[i]!; e < end; ++e)
        s -= freeWeight[e]! * pk[freeNeighbour[e]!]!;
      qk[i] = s;
      pq += pi * s;
    }
    return pq;
  }

  function spmv2(
    pa: Float64Array,
    pb: Float64Array,
    qa: Float64Array,
    qb: Float64Array,
  ): void {
    let pqa: number = 0;
    let pqb: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const di: number = degree[i]!;
      const pai: number = pa[i]!;
      const pbi: number = pb[i]!;
      let sa: number = di * pai;
      let sb: number = di * pbi;
      const end: number = freeOffsets[i + 1]!;
      for (let e: number = freeOffsets[i]!; e < end; ++e) {
        const w: number = freeWeight[e]!;
        const nb: number = freeNeighbour[e]!;
        sa -= w * pa[nb]!;
        sb -= w * pb[nb]!;
      }
      qa[i] = sa;
      qb[i] = sb;
      pqa += pai * sa;
      pqb += pbi * sb;
    }
    pairPq[0] = pqa;
    pairPq[1] = pqb;
  }

  function advanceChannel(
    xk: Float64Array,
    rk: Float64Array,
    zk: Float64Array,
    pk: Float64Array,
    qk: Float64Array,
    rzk: number,
    pqk: number,
    tolk: number,
  ): number {
    if (!(pqk > 0)) return -1;
    const alpha: number = rzk / pqk;
    let rr: number = 0;
    let next: number = 0;
    for (let i: number = 0; i < n; ++i) {
      xk[i] = xk[i]! + alpha * pk[i]!;
      const ri: number = rk[i]! - alpha * qk[i]!;
      rk[i] = ri;
      const zi: number = ri / degree[i]!;
      zk[i] = zi;
      rr += ri * ri;
      next += ri * zi;
    }
    if (rr <= tolk) return -1;
    const beta: number = next / rzk;
    for (let i: number = 0; i < n; ++i) pk[i] = zk[i]! + beta * pk[i]!;
    return next;
  }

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
    if (scale === 0) {
      if (profile !== undefined) profile.iterations += 1;
      return x;
    }
    const tolerance: number = 1e-12 * scale;
    let iterations: number = 0;
    for (let iteration: number = 0; iteration < n; ++iteration) {
      iterations = iteration + 1;
      const pq: number = spmv1(p, q);
      const next: number = advanceChannel(x, r, z, p, q, rz, pq, tolerance);
      if (next < 0) break;
      rz = next;
    }
    if (profile !== undefined) profile.iterations += iterations;
    return x;
  }

  function solve3(
    rhs0: Float64Array,
    rhs1: Float64Array,
    rhs2: Float64Array,
  ): [Float64Array, Float64Array, Float64Array] {
    if (profile !== undefined) profile.solves += 3;
    if (r1 === null) {
      r1 = new Float64Array(n);
      z1 = new Float64Array(n);
      p1 = new Float64Array(n);
      q1 = new Float64Array(n);
      r2 = new Float64Array(n);
      z2 = new Float64Array(n);
      p2 = new Float64Array(n);
      q2 = new Float64Array(n);
      p3 = new Float64Array(3 * n);
      freeNeighbour3 = new Int32Array(totalFreeEdges);
      for (let e: number = 0; e < totalFreeEdges; ++e)
        freeNeighbour3[e] = 3 * freeNeighbour[e]!;
    }
    const r0b: Float64Array = r;
    const z0b: Float64Array = z;
    const p0b: Float64Array = p;
    const q0b: Float64Array = q;
    const r1b: Float64Array = r1;
    const z1b: Float64Array = z1!;
    const p1b: Float64Array = p1!;
    const q1b: Float64Array = q1!;
    const r2b: Float64Array = r2!;
    const z2b: Float64Array = z2!;
    const p2b: Float64Array = p2!;
    const q2b: Float64Array = q2!;
    const p3b: Float64Array = p3!;
    const nb3Arr: Int32Array = freeNeighbour3!;

    const x0: Float64Array = new Float64Array(n);
    const x1: Float64Array = new Float64Array(n);
    const x2: Float64Array = new Float64Array(n);
    r0b.set(rhs0);
    r1b.set(rhs1);
    r2b.set(rhs2);

    let scale0: number = 0;
    let scale1: number = 0;
    let scale2: number = 0;
    let rz0: number = 0;
    let rz1: number = 0;
    let rz2: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const di: number = degree[i]!;
      const r0i: number = r0b[i]!;
      const z0i: number = r0i / di;
      z0b[i] = z0i;
      p0b[i] = z0i;
      scale0 += r0i * r0i;
      rz0 += r0i * z0i;

      const r1i: number = r1b[i]!;
      const z1i: number = r1i / di;
      z1b[i] = z1i;
      p1b[i] = z1i;
      scale1 += r1i * r1i;
      rz1 += r1i * z1i;

      const r2i: number = r2b[i]!;
      const z2i: number = r2i / di;
      z2b[i] = z2i;
      p2b[i] = z2i;
      scale2 += r2i * r2i;
      rz2 += r2i * z2i;

      const o3: number = 3 * i;
      p3b[o3] = z0i;
      p3b[o3 + 1] = z1i;
      p3b[o3 + 2] = z2i;
    }

    const tol0: number = 1e-12 * scale0;
    const tol1: number = 1e-12 * scale1;
    const tol2: number = 1e-12 * scale2;
    let active0: boolean = scale0 !== 0;
    let active1: boolean = scale1 !== 0;
    let active2: boolean = scale2 !== 0;
    let iter0: number = active0 ? 0 : 1;
    let iter1: number = active1 ? 0 : 1;
    let iter2: number = active2 ? 0 : 1;
    let p3Synced: boolean = active0 && active1 && active2;

    for (
      let iteration: number = 0;
      iteration < n && (active0 || active1 || active2);
      ++iteration
    ) {
      if (active0 && active1 && active2) {
        iter0 = iteration + 1;
        iter1 = iteration + 1;
        iter2 = iteration + 1;
        let pq0: number = 0;
        let pq1: number = 0;
        let pq2: number = 0;
        for (let i: number = 0; i < n; ++i) {
          const di: number = degree[i]!;
          const o3: number = 3 * i;
          const p0i: number = p3b[o3]!;
          const p1i: number = p3b[o3 + 1]!;
          const p2i: number = p3b[o3 + 2]!;
          let s0: number = di * p0i;
          let s1: number = di * p1i;
          let s2: number = di * p2i;
          const end: number = freeOffsets[i + 1]!;
          for (let e: number = freeOffsets[i]!; e < end; ++e) {
            const w: number = freeWeight[e]!;
            const nb3: number = nb3Arr[e]!;
            s0 -= w * p3b[nb3]!;
            s1 -= w * p3b[nb3 + 1]!;
            s2 -= w * p3b[nb3 + 2]!;
          }
          q0b[i] = s0;
          q1b[i] = s1;
          q2b[i] = s2;
          pq0 += p0i * s0;
          pq1 += p1i * s1;
          pq2 += p2i * s2;
        }
        const ok0: boolean = pq0 > 0;
        const ok1: boolean = pq1 > 0;
        const ok2: boolean = pq2 > 0;
        if (ok0 && ok1 && ok2) {
          const a0: number = rz0 / pq0;
          const a1: number = rz1 / pq1;
          const a2: number = rz2 / pq2;
          let rr0: number = 0;
          let rr1: number = 0;
          let rr2: number = 0;
          let next0: number = 0;
          let next1: number = 0;
          let next2: number = 0;
          for (let i: number = 0; i < n; ++i) {
            const di: number = degree[i]!;
            const o3: number = 3 * i;
            x0[i] = x0[i]! + a0 * p3b[o3]!;
            const r0i: number = r0b[i]! - a0 * q0b[i]!;
            r0b[i] = r0i;
            const z0i: number = r0i / di;
            z0b[i] = z0i;
            rr0 += r0i * r0i;
            next0 += r0i * z0i;

            x1[i] = x1[i]! + a1 * p3b[o3 + 1]!;
            const r1i: number = r1b[i]! - a1 * q1b[i]!;
            r1b[i] = r1i;
            const z1i: number = r1i / di;
            z1b[i] = z1i;
            rr1 += r1i * r1i;
            next1 += r1i * z1i;

            x2[i] = x2[i]! + a2 * p3b[o3 + 2]!;
            const r2i: number = r2b[i]! - a2 * q2b[i]!;
            r2b[i] = r2i;
            const z2i: number = r2i / di;
            z2b[i] = z2i;
            rr2 += r2i * r2i;
            next2 += r2i * z2i;
          }
          if (rr0 <= tol0) active0 = false;
          if (rr1 <= tol1) active1 = false;
          if (rr2 <= tol2) active2 = false;
          if (active0 && active1 && active2) {
            const b0: number = next0 / rz0;
            const b1: number = next1 / rz1;
            const b2: number = next2 / rz2;
            for (let i: number = 0; i < n; ++i) {
              const o3: number = 3 * i;
              p3b[o3] = z0b[i]! + b0 * p3b[o3]!;
              p3b[o3 + 1] = z1b[i]! + b1 * p3b[o3 + 1]!;
              p3b[o3 + 2] = z2b[i]! + b2 * p3b[o3 + 2]!;
            }
            rz0 = next0;
            rz1 = next1;
            rz2 = next2;
          } else {
            // Transitioning out of 3-way lockstep: scatter remaining active channels
            // from interleaved `p3b` into individual `p0b/p1b/p2b` once.
            if (active0) {
              const b0: number = next0 / rz0;
              for (let i: number = 0; i < n; ++i)
                p0b[i] = z0b[i]! + b0 * p3b[3 * i]!;
              rz0 = next0;
            }
            if (active1) {
              const b1: number = next1 / rz1;
              for (let i: number = 0; i < n; ++i)
                p1b[i] = z1b[i]! + b1 * p3b[3 * i + 1]!;
              rz1 = next1;
            }
            if (active2) {
              const b2: number = next2 / rz2;
              for (let i: number = 0; i < n; ++i)
                p2b[i] = z2b[i]! + b2 * p3b[3 * i + 2]!;
              rz2 = next2;
            }
            p3Synced = false;
          }
          continue;
        }
        if (p3Synced) {
          for (let i: number = 0; i < n; ++i) {
            const o3: number = 3 * i;
            p0b[i] = p3b[o3]!;
            p1b[i] = p3b[o3 + 1]!;
            p2b[i] = p3b[o3 + 2]!;
          }
          p3Synced = false;
        }
        const n0: number = advanceChannel(
          x0,
          r0b,
          z0b,
          p0b,
          q0b,
          rz0,
          pq0,
          tol0,
        );
        if (n0 < 0) active0 = false;
        else rz0 = n0;
        const n1: number = advanceChannel(
          x1,
          r1b,
          z1b,
          p1b,
          q1b,
          rz1,
          pq1,
          tol1,
        );
        if (n1 < 0) active1 = false;
        else rz1 = n1;
        const n2: number = advanceChannel(
          x2,
          r2b,
          z2b,
          p2b,
          q2b,
          rz2,
          pq2,
          tol2,
        );
        if (n2 < 0) active2 = false;
        else rz2 = n2;
        continue;
      }
      if (active0 && active1) {
        iter0 = iteration + 1;
        iter1 = iteration + 1;
        spmv2(p0b, p1b, q0b, q1b);
        const n0: number = advanceChannel(
          x0,
          r0b,
          z0b,
          p0b,
          q0b,
          rz0,
          pairPq[0]!,
          tol0,
        );
        if (n0 < 0) active0 = false;
        else rz0 = n0;
        const n1: number = advanceChannel(
          x1,
          r1b,
          z1b,
          p1b,
          q1b,
          rz1,
          pairPq[1]!,
          tol1,
        );
        if (n1 < 0) active1 = false;
        else rz1 = n1;
        continue;
      }
      if (active0 && active2) {
        iter0 = iteration + 1;
        iter2 = iteration + 1;
        spmv2(p0b, p2b, q0b, q2b);
        const n0: number = advanceChannel(
          x0,
          r0b,
          z0b,
          p0b,
          q0b,
          rz0,
          pairPq[0]!,
          tol0,
        );
        if (n0 < 0) active0 = false;
        else rz0 = n0;
        const n2: number = advanceChannel(
          x2,
          r2b,
          z2b,
          p2b,
          q2b,
          rz2,
          pairPq[1]!,
          tol2,
        );
        if (n2 < 0) active2 = false;
        else rz2 = n2;
        continue;
      }
      if (active1 && active2) {
        iter1 = iteration + 1;
        iter2 = iteration + 1;
        spmv2(p1b, p2b, q1b, q2b);
        const n1: number = advanceChannel(
          x1,
          r1b,
          z1b,
          p1b,
          q1b,
          rz1,
          pairPq[0]!,
          tol1,
        );
        if (n1 < 0) active1 = false;
        else rz1 = n1;
        const n2: number = advanceChannel(
          x2,
          r2b,
          z2b,
          p2b,
          q2b,
          rz2,
          pairPq[1]!,
          tol2,
        );
        if (n2 < 0) active2 = false;
        else rz2 = n2;
        continue;
      }
      if (active0) {
        iter0 = iteration + 1;
        const pq0: number = spmv1(p0b, q0b);
        const n0: number = advanceChannel(
          x0,
          r0b,
          z0b,
          p0b,
          q0b,
          rz0,
          pq0,
          tol0,
        );
        if (n0 < 0) active0 = false;
        else rz0 = n0;
      } else if (active1) {
        iter1 = iteration + 1;
        const pq1: number = spmv1(p1b, q1b);
        const n1: number = advanceChannel(
          x1,
          r1b,
          z1b,
          p1b,
          q1b,
          rz1,
          pq1,
          tol1,
        );
        if (n1 < 0) active1 = false;
        else rz1 = n1;
      } else {
        iter2 = iteration + 1;
        const pq2: number = spmv1(p2b, q2b);
        const n2: number = advanceChannel(
          x2,
          r2b,
          z2b,
          p2b,
          q2b,
          rz2,
          pq2,
          tol2,
        );
        if (n2 < 0) active2 = false;
        else rz2 = n2;
      }
    }
    if (profile !== undefined) profile.iterations += iter0 + iter1 + iter2;
    return [x0, x1, x2];
  }

  return { unknown, nodes, boundary, solve, solve3 };
}
