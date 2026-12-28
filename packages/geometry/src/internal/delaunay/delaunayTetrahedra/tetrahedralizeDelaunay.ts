import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { insphere } from "../../binary64/insphere";
import { orient2d } from "../../binary64/orient2d";
import { orient3d } from "../../binary64/orient3d";

/**
 * Even-permutation face table for a tetrahedron `(v0, v1, v2, v3)`:
 * face `f` is opposite vertex `f` and oriented so `orient3d(fa, fb, fc, v_f) === orient3d(v0, v1, v2, v3)`.
 */
const FACE_A: readonly [number, number, number, number] = [1, 0, 0, 0];
const FACE_B: readonly [number, number, number, number] = [3, 2, 3, 1];
const FACE_C: readonly [number, number, number, number] = [2, 3, 1, 2];

/** Horizon finite-edge vertex offsets for a hull cell `(h0, h1, h2, n)` across face `f in {0, 1, 2}`. */
const HULL_EDGE_A: readonly [number, number, number] = [1, 2, 0];
const HULL_EDGE_B: readonly [number, number, number] = [2, 0, 1];

/**
 * The Delaunay tetrahedralization of points by Bowyer-Watson insertion in their
 * given order after seeding a simplex, using adaptive Shewchuk `orient3d` and `insphere`
 * predicates with zero coordinate joggle.
 *
 * Maintains explicit face-adjacency across active finite and hull (infinite)
 * tetrahedra so each point insertion locates its seed cell by visibility walk,
 * expands the Delaunay cavity and any cospherical/coplanar boundary faces by BFS
 * in O(|cavity|), recycles freed cell slots in place, and creates every new finite
 * tetrahedron directly from the certified visible boundary face without repeating
 * Shewchuk `orient3d`.
 *
 * Parameter points: The points.
 * Returns: The mesh, each tetrahedron positively oriented on the exact input
 * points.
 */
export function tetrahedralizeDelaunay(
  points: readonly IAutoMovieVector3[],
): IAutoMovieTetrahedralizedMesh {
  const n: number = points.length;
  const exact: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(n);
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    exact[i] = { x: p.x, y: p.y, z: p.z };
  }
  if (n < 4) return { tetrahedra: [], points: exact };

  const px: Float64Array = new Float64Array(n);
  const py: Float64Array = new Float64Array(n);
  const pz: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector3 = exact[i]!;
    px[i] = p.x;
    py[i] = p.y;
    pz[i] = p.z;
  }

  function sideOf(a: number, b: number, c: number, d: number): number {
    return orient3d(
      px[a]!,
      py[a]!,
      pz[a]!,
      px[b]!,
      py[b]!,
      pz[b]!,
      px[c]!,
      py[c]!,
      pz[c]!,
      px[d]!,
      py[d]!,
      pz[d]!,
    );
  }

  // Start with the first four affinely independent points and use `n` as the vertex at infinity.
  const origin: IAutoMovieVector3 = exact[0]!;
  let line: number = -1;
  for (let i: number = 1; i < n; ++i) {
    const p: IAutoMovieVector3 = exact[i]!;
    if (p.x !== origin.x || p.y !== origin.y || p.z !== origin.z) {
      line = i;
      break;
    }
  }
  if (line < 0) return { tetrahedra: [], points: exact };
  const through: IAutoMovieVector3 = exact[line]!;
  let plane: number = -1;
  for (let i: number = 1; i < n; ++i) {
    const p: IAutoMovieVector3 = exact[i]!;
    if (
      orient2d(origin.x, origin.y, through.x, through.y, p.x, p.y) !== 0 ||
      orient2d(origin.x, origin.z, through.x, through.z, p.x, p.z) !== 0 ||
      orient2d(origin.y, origin.z, through.y, through.z, p.y, p.z) !== 0
    ) {
      plane = i;
      break;
    }
  }
  if (plane < 0) return { tetrahedra: [], points: exact };
  let apex: number = -1;
  let seedOrient: number = 0;
  for (let i: number = 1; i < n; ++i) {
    const o: number = sideOf(0, line, plane, i);
    if (o !== 0) {
      apex = i;
      seedOrient = o;
      break;
    }
  }
  if (apex < 0) return { tetrahedra: [], points: exact };

  // Active tetrahedra stored in place with explicit 4-face adjacency and free-list recycling.
  let cellCap: number = Math.max(64, n * 8);
  let cells: Int32Array = new Int32Array(cellCap * 4);
  let adj: Int32Array = new Int32Array(cellCap * 4);
  let adjFace: Uint8Array = new Uint8Array(cellCap * 4);
  let cellAlive: Uint8Array = new Uint8Array(cellCap);
  let cellSphere: Float64Array = new Float64Array(cellCap * 4);
  let inCavity: Int32Array = new Int32Array(cellCap);
  let cellCount: number = 0;

  let freeStack: Int32Array = new Int32Array(cellCap);
  let freeTop: number = 0;

  let cavityCap: number = 64;
  let cavityQueue: Int32Array = new Int32Array(cavityCap);

  let boundaryCap: number = 128;
  let bndA: Int32Array = new Int32Array(boundaryCap);
  let bndB: Int32Array = new Int32Array(boundaryCap);
  let bndC: Int32Array = new Int32Array(boundaryCap);
  let bndNbr: Int32Array = new Int32Array(boundaryCap);
  let bndNbrFace: Uint8Array = new Uint8Array(boundaryCap);
  let newCells: Int32Array = new Int32Array(boundaryCap);

  // Reusable stamped open-addressing hash table for pairing internal cavity edges in O(|cavity|).
  let edgeHtSize: number = 256;
  let edgeHtStamp: Int32Array = new Int32Array(edgeHtSize);
  let edgeHtU: Int32Array = new Int32Array(edgeHtSize);
  let edgeHtV: Int32Array = new Int32Array(edgeHtSize);
  let edgeHtCell: Int32Array = new Int32Array(edgeHtSize);
  let edgeHtFace: Uint8Array = new Uint8Array(edgeHtSize);
  let edgeStamp: number = 0;
  let visitStamp: number = 0;

  function growCells(needed: number): void {
    if (needed <= cellCap) return;
    let nextCap: number = cellCap;
    while (nextCap < needed) nextCap *= 2;
    const nextCells: Int32Array = new Int32Array(nextCap * 4);
    nextCells.set(cells);
    cells = nextCells;
    const nextAdj: Int32Array = new Int32Array(nextCap * 4);
    nextAdj.set(adj);
    adj = nextAdj;
    const nextAdjFace: Uint8Array = new Uint8Array(nextCap * 4);
    nextAdjFace.set(adjFace);
    adjFace = nextAdjFace;
    const nextAlive: Uint8Array = new Uint8Array(nextCap);
    nextAlive.set(cellAlive);
    cellAlive = nextAlive;
    const nextSphere: Float64Array = new Float64Array(nextCap * 4);
    nextSphere.set(cellSphere);
    cellSphere = nextSphere;
    const nextCavity: Int32Array = new Int32Array(nextCap);
    nextCavity.set(inCavity);
    inCavity = nextCavity;
    const nextFree: Int32Array = new Int32Array(nextCap);
    nextFree.set(freeStack.subarray(0, freeTop));
    freeStack = nextFree;
    cellCap = nextCap;
  }

  function allocCell(): number {
    if (freeTop > 0) return freeStack[--freeTop]!;
    if (cellCount === cellCap) growCells(cellCount + 1);
    return cellCount++;
  }

  function link(c1: number, f1: number, c2: number, f2: number): void {
    adj[c1 * 4 + f1] = c2;
    adjFace[c1 * 4 + f1] = f2;
    adj[c2 * 4 + f2] = c1;
    adjFace[c2 * 4 + f2] = f1;
  }

  function writeSphereBound(
    slot: number,
    a: number,
    b: number,
    c: number,
    d: number,
  ): void {
    const base: number = slot * 4;
    const ax: number = px[a]!;
    const ay: number = py[a]!;
    const az: number = pz[a]!;
    const rbx: number = px[b]! - ax;
    const rby: number = py[b]! - ay;
    const rbz: number = pz[b]! - az;
    const rcx: number = px[c]! - ax;
    const rcy: number = py[c]! - ay;
    const rcz: number = pz[c]! - az;
    const rdx: number = px[d]! - ax;
    const rdy: number = py[d]! - ay;
    const rdz: number = pz[d]! - az;
    const b2: number = rbx * rbx + rby * rby + rbz * rbz;
    const c2: number = rcx * rcx + rcy * rcy + rcz * rcz;
    const d2: number = rdx * rdx + rdy * rdy + rdz * rdz;
    const maxL2: number = b2 > c2 ? (b2 > d2 ? b2 : d2) : c2 > d2 ? c2 : d2;
    const cdx: number = rcy * rdz - rcz * rdy;
    const cdy: number = rcz * rdx - rcx * rdz;
    const cdz: number = rcx * rdy - rcy * rdx;
    const det: number = rbx * cdx + rby * cdy + rbz * cdz;
    const absDet: number = det < 0 ? -det : det;
    if (
      maxL2 > 1e-200 &&
      maxL2 < 1e200 &&
      absDet > 1e-6 * maxL2 * Math.sqrt(maxL2)
    ) {
      const dbx: number = rdy * rbz - rdz * rby;
      const dby: number = rdz * rbx - rdx * rbz;
      const dbz: number = rdx * rby - rdy * rbx;
      const bcx: number = rby * rcz - rbz * rcy;
      const bcy: number = rbz * rcx - rbx * rcz;
      const bcz: number = rbx * rcy - rby * rcx;
      const inv2Det: number = 0.5 / det;
      const ux: number = (b2 * cdx + c2 * dbx + d2 * bcx) * inv2Det;
      const uy: number = (b2 * cdy + c2 * dby + d2 * bcy) * inv2Det;
      const uz: number = (b2 * cdz + c2 * dbz + d2 * bcz) * inv2Det;
      const r2: number = ux * ux + uy * uy + uz * uz;
      if (r2 < 1e200) {
        const ox: number = ax + ux;
        const oy: number = ay + uy;
        const oz: number = az + uz;
        const r: number = Math.sqrt(r2);
        const scale: number =
          r +
          Math.sqrt(maxL2) +
          (ox < 0 ? -ox : ox) +
          (oy < 0 ? -oy : oy) +
          (oz < 0 ? -oz : oz);
        const rBound: number = r + 1e-5 * scale + 1e-12;
        cellSphere[base] = ox;
        cellSphere[base + 1] = oy;
        cellSphere[base + 2] = oz;
        cellSphere[base + 3] = rBound * rBound;
        return;
      }
    }
    cellSphere[base] = 0;
    cellSphere[base + 1] = 0;
    cellSphere[base + 2] = 0;
    cellSphere[base + 3] = Infinity;
  }

  function cellContainsInBall(
    c: number,
    pointIndex: number,
    qx: number,
    qy: number,
    qz: number,
  ): boolean {
    const base: number = c * 4;
    const c0: number = cells[base]!;
    const c1: number = cells[base + 1]!;
    const c2: number = cells[base + 2]!;
    const c3: number = cells[base + 3]!;
    if (c3 === n) return sideOf(c0, c1, c2, pointIndex) < 0;
    const dxq: number = qx - cellSphere[base]!;
    const dyq: number = qy - cellSphere[base + 1]!;
    const dzq: number = qz - cellSphere[base + 2]!;
    if (dxq * dxq + dyq * dyq + dzq * dzq > cellSphere[base + 3]!) return false;
    return (
      insphere(
        px[c0]!,
        py[c0]!,
        pz[c0]!,
        px[c1]!,
        py[c1]!,
        pz[c1]!,
        px[c2]!,
        py[c2]!,
        pz[c2]!,
        px[c3]!,
        py[c3]!,
        pz[c3]!,
        qx,
        qy,
        qz,
      ) < 0
    );
  }

  // Seed finite simplex cell 0 (positively oriented: orient3d < 0) and 4 hull cells 1..4.
  const sa: number = seedOrient < 0 ? 0 : line;
  const sb: number = seedOrient < 0 ? line : 0;
  const sc: number = plane;
  const sd: number = apex;
  cells[0] = sa;
  cells[1] = sb;
  cells[2] = sc;
  cells[3] = sd;
  cellAlive[0] = 1;
  writeSphereBound(0, sa, sb, sc, sd);

  // Hull 1 across f=0 (opp sa): reversed (sb, sd, sc) -> (sb, sc, sd, n)
  cells[4] = sb;
  cells[5] = sc;
  cells[6] = sd;
  cells[7] = n;
  cellAlive[1] = 1;
  // Hull 2 across f=1 (opp sb): reversed (sa, sc, sd) -> (sa, sd, sc, n)
  cells[8] = sa;
  cells[9] = sd;
  cells[10] = sc;
  cells[11] = n;
  cellAlive[2] = 1;
  // Hull 3 across f=2 (opp sc): reversed (sa, sd, sb) -> (sa, sb, sd, n)
  cells[12] = sa;
  cells[13] = sb;
  cells[14] = sd;
  cells[15] = n;
  cellAlive[3] = 1;
  // Hull 4 across f=3 (opp sd): reversed (sa, sb, sc) -> (sa, sc, sb, n)
  cells[16] = sa;
  cells[17] = sc;
  cells[18] = sb;
  cells[19] = n;
  cellAlive[4] = 1;
  cellCount = 5;

  link(0, 0, 1, 3);
  link(0, 1, 2, 3);
  link(0, 2, 3, 3);
  link(0, 3, 4, 3);
  link(1, 0, 2, 0);
  link(1, 1, 3, 0);
  link(1, 2, 4, 0);
  link(2, 1, 4, 2);
  link(2, 2, 3, 1);
  link(3, 2, 4, 1);

  let lastCell: number = 0;

  function pairInternalEdge(
    u: number,
    v: number,
    cell: number,
    face: number,
    htMask: number,
  ): void {
    const low: number = u < v ? u : v;
    const high: number = u < v ? v : u;
    let h: number = Math.imul(low, 0x9e3779b1) ^ Math.imul(high, 0x85ebca6b);
    h ^= h >>> 16;
    let slot: number = h & htMask;
    while (edgeHtStamp[slot] === edgeStamp) {
      if (edgeHtU[slot] === low && edgeHtV[slot] === high) {
        link(cell, face, edgeHtCell[slot]!, edgeHtFace[slot]!);
        return;
      }
      slot = (slot + 1) & htMask;
    }
    edgeHtStamp[slot] = edgeStamp;
    edgeHtU[slot] = low;
    edgeHtV[slot] = high;
    edgeHtCell[slot] = cell;
    edgeHtFace[slot] = face;
  }

  for (let i: number = 1; i < n; ++i) {
    if (i === line || i === plane || i === apex) continue;
    const qx: number = px[i]!;
    const qy: number = py[i]!;
    const qz: number = pz[i]!;

    // 1. Visibility walk from `lastCell` to locate a seed cavity cell (or detect a duplicate point).
    let cur: number = lastCell;
    let seed: number = -1;
    let isDuplicate: boolean = false;
    const walkLimit: number = cellCount + 8;
    for (let step: number = 0; step < walkLimit; ++step) {
      const base: number = cur * 4;
      const v0: number = cells[base]!;
      const v1: number = cells[base + 1]!;
      const v2: number = cells[base + 2]!;
      const v3: number = cells[base + 3]!;
      if (v3 === n) {
        if (sideOf(v0, v1, v2, i) < 0) {
          seed = cur;
          break;
        }
        cur = adj[base + 3]!;
        continue;
      }
      let stepped: boolean = false;
      for (let k: number = 0; k < 4; ++k) {
        const f: number = (step + k) & 3;
        const fa: number = cells[base + FACE_A[f]!]!;
        const fb: number = cells[base + FACE_B[f]!]!;
        const fc: number = cells[base + FACE_C[f]!]!;
        if (sideOf(fa, fb, fc, i) > 0) {
          cur = adj[base + f]!;
          stepped = true;
          break;
        }
      }
      if (!stepped) {
        // Inside or on the boundary of finite cell `cur`.
        if (
          (qx === px[v0] && qy === py[v0] && qz === pz[v0]) ||
          (qx === px[v1] && qy === py[v1] && qz === pz[v1]) ||
          (qx === px[v2] && qy === py[v2] && qz === pz[v2]) ||
          (qx === px[v3] && qy === py[v3] && qz === pz[v3])
        ) {
          isDuplicate = true;
        } else {
          seed = cur;
        }
        break;
      }
    }
    if (isDuplicate) continue;
    if (seed < 0) {
      for (let c: number = 0; c < cellCount; ++c) {
        if (cellAlive[c] === 1 && cellContainsInBall(c, i, qx, qy, qz)) {
          seed = c;
          break;
        }
      }
      if (seed < 0) continue;
    }

    // 2. Cavity BFS over face-adjacent cells in the Delaunay ball.
    ++visitStamp;
    if (visitStamp === 0x7fffffff) {
      inCavity.fill(0);
      visitStamp = 1;
    }
    let cavityCount: number = 0;
    inCavity[seed] = visitStamp;
    cavityQueue[cavityCount++] = seed;

    for (let q: number = 0; q < cavityCount; ++q) {
      const c: number = cavityQueue[q]!;
      const base: number = c * 4;
      for (let f: number = 0; f < 4; ++f) {
        const nb: number = adj[base + f]!;
        if (inCavity[nb] === visitStamp) continue;
        if (!cellContainsInBall(nb, i, qx, qy, qz)) continue;
        inCavity[nb] = visitStamp;
        if (cavityCount === cavityCap) {
          cavityCap *= 2;
          const grown: Int32Array = new Int32Array(cavityCap);
          grown.set(cavityQueue.subarray(0, cavityCount));
          cavityQueue = grown;
        }
        cavityQueue[cavityCount++] = nb;
      }
    }

    const bfsCount: number = cavityCount;

    // 3. Star-shapedness / cospherical expansion directly via adjacency (zero face-hash rebuild).
    for (let q: number = 0; q < cavityCount; ++q) {
      const c: number = cavityQueue[q]!;
      const base: number = c * 4;
      const isHull: boolean = cells[base + 3] === n;
      for (let f: number = 0; f < 4; ++f) {
        const nb: number = adj[base + f]!;
        if (inCavity[nb] === visitStamp) continue;
        if (isHull && (f < 3 || q < bfsCount)) continue;
        const fa: number = cells[base + FACE_A[f]!]!;
        const fb: number = cells[base + FACE_B[f]!]!;
        const fc: number = cells[base + FACE_C[f]!]!;
        if (sideOf(fa, fb, fc, i) >= 0) {
          inCavity[nb] = visitStamp;
          if (cavityCount === cavityCap) {
            cavityCap *= 2;
            const grown: Int32Array = new Int32Array(cavityCap);
            grown.set(cavityQueue.subarray(0, cavityCount));
            cavityQueue = grown;
          }
          cavityQueue[cavityCount++] = nb;
        }
      }
    }

    // 4. Extract certified visible cavity boundary faces directly from `adj`.
    let boundaryCount: number = 0;
    for (let q: number = 0; q < cavityCount; ++q) {
      const c: number = cavityQueue[q]!;
      const base: number = c * 4;
      const isHull: boolean = cells[base + 3] === n;
      for (let f: number = 0; f < 4; ++f) {
        const nb: number = adj[base + f]!;
        if (inCavity[nb] === visitStamp) continue;
        if (boundaryCount === boundaryCap) {
          boundaryCap *= 2;
          const gA: Int32Array = new Int32Array(boundaryCap);
          gA.set(bndA.subarray(0, boundaryCount));
          bndA = gA;
          const gB: Int32Array = new Int32Array(boundaryCap);
          gB.set(bndB.subarray(0, boundaryCount));
          bndB = gB;
          const gC: Int32Array = new Int32Array(boundaryCap);
          gC.set(bndC.subarray(0, boundaryCount));
          bndC = gC;
          const gN: Int32Array = new Int32Array(boundaryCap);
          gN.set(bndNbr.subarray(0, boundaryCount));
          bndNbr = gN;
          const gNF: Uint8Array = new Uint8Array(boundaryCap);
          gNF.set(bndNbrFace.subarray(0, boundaryCount));
          bndNbrFace = gNF;
          newCells = new Int32Array(boundaryCap);
        }
        bndNbr[boundaryCount] = nb;
        bndNbrFace[boundaryCount] = adjFace[base + f]!;
        if (isHull && f < 3) {
          bndA[boundaryCount] = cells[base + HULL_EDGE_A[f]!]!;
          bndB[boundaryCount] = cells[base + HULL_EDGE_B[f]!]!;
          bndC[boundaryCount] = n;
        } else {
          bndA[boundaryCount] = cells[base + FACE_A[f]!]!;
          bndB[boundaryCount] = cells[base + FACE_B[f]!]!;
          bndC[boundaryCount] = cells[base + FACE_C[f]!]!;
        }
        ++boundaryCount;
      }
    }

    // 5. Recycle removed cavity cells in place.
    for (let q: number = 0; q < cavityCount; ++q) {
      const c: number = cavityQueue[q]!;
      cellAlive[c] = 0;
      freeStack[freeTop++] = c;
    }

    // 6. Create new cells from boundary faces (zero duplicate orient3d) and wire adjacency in O(|cavity|).
    const neededEdges: number = boundaryCount * 3;
    if (edgeHtSize < neededEdges * 2) {
      while (edgeHtSize < neededEdges * 2) edgeHtSize *= 2;
      edgeHtStamp = new Int32Array(edgeHtSize);
      edgeHtU = new Int32Array(edgeHtSize);
      edgeHtV = new Int32Array(edgeHtSize);
      edgeHtCell = new Int32Array(edgeHtSize);
      edgeHtFace = new Uint8Array(edgeHtSize);
      edgeStamp = 0;
    }
    ++edgeStamp;
    if (edgeStamp === 0x7fffffff) {
      edgeHtStamp.fill(0);
      edgeStamp = 1;
    }
    const htMask: number = edgeHtSize - 1;
    let finiteSample: number = -1;

    for (let b: number = 0; b < boundaryCount; ++b) {
      const nc: number = allocCell();
      newCells[b] = nc;
      cellAlive[nc] = 1;
      const base: number = nc * 4;
      const va: number = bndA[b]!;
      const vb: number = bndB[b]!;
      const vc: number = bndC[b]!;
      const nb: number = bndNbr[b]!;
      const nbf: number = bndNbrFace[b]!;
      if (vc === n) {
        cells[base] = va;
        cells[base + 1] = vb;
        cells[base + 2] = i;
        cells[base + 3] = n;
        link(nc, 2, nb, nbf);
        pairInternalEdge(vb, n, nc, 0, htMask);
        pairInternalEdge(va, n, nc, 1, htMask);
        pairInternalEdge(va, vb, nc, 3, htMask);
      } else {
        cells[base] = va;
        cells[base + 1] = vb;
        cells[base + 2] = vc;
        cells[base + 3] = i;
        writeSphereBound(nc, va, vb, vc, i);
        link(nc, 3, nb, nbf);
        pairInternalEdge(vb, vc, nc, 0, htMask);
        pairInternalEdge(vc, va, nc, 1, htMask);
        pairInternalEdge(va, vb, nc, 2, htMask);
        finiteSample = nc;
      }
    }
    lastCell = finiteSample >= 0 ? finiteSample : newCells[0]!;
  }

  const tetrahedra: Array<[number, number, number, number]> = [];
  for (let c: number = 0; c < cellCount; ++c) {
    if (cellAlive[c] === 0) continue;
    const base: number = c * 4;
    const c3: number = cells[base + 3]!;
    if (c3 < n)
      tetrahedra.push([
        cells[base]!,
        cells[base + 1]!,
        cells[base + 2]!,
        c3,
      ]);
  }
  return { tetrahedra, points: exact };
}
