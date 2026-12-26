import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieFairSolidMesh } from "../../geometry/solid/IAutoMovieFairSolidMesh";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryShortestPathOperations from "../../operations/AutoMovieGeometryShortestPathOperations";
import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { prepareSparseLdl } from "../sparse-linear-algebra/prepareSparseLdl";
import { solveSparseLdl } from "../sparse-linear-algebra/solveSparseLdl";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
type IShortestPathEntry = AutoMovieGeometryShortestPathOperations.IShortestPathEntry;
const searchShortestPaths = AutoMovieGeometryShortestPathOperations.searchShortestPaths;

export function fairSolidMesh(
  mesh: IAutoMovieSolidMesh.IMesh,
  regions: IAutoMovieFairSolidMesh.IRegions,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const count: number = mesh.positions.length / 3;
  if (regions.length === 0) return { success: true, value: 0 };
  let radius: number = 0;
  let totalSources: number = 0;
  for (let ri: number = 0; ri < regions.length; ++ri) {
    const region = regions[ri]!;
    const vLen: number = region.vertices.length;
    if (vLen === 0 || region.radius <= 0)
      return refuseGeometry(
        "mesh",
        `fairAutoMovieSolidMesh: a region of radius ${region.radius} has no sources, a source that is no vertex, or no positive radius`,
        { path: "regions", value: region },
      );
    for (let vi: number = 0; vi < vLen; ++vi) {
      const v: number = region.vertices[vi]!;
      if (v < 0 || v >= count)
        return refuseGeometry(
          "mesh",
          `fairAutoMovieSolidMesh: a region of radius ${region.radius} has no sources, a source that is no vertex, or no positive radius`,
          { path: "regions", value: region },
        );
    }
    if (region.radius > radius) radius = region.radius;
    totalSources += vLen;
  }

  const meshPos: number[] = mesh.positions;
  const hashF64: Float64Array = new Float64Array(3);
  const hashU32: Uint32Array = new Uint32Array(hashF64.buffer);
  function hashTriple(a: number, b: number, c: number): number {
    hashF64[0] = a === 0 ? 0 : a;
    hashF64[1] = b === 0 ? 0 : b;
    hashF64[2] = c === 0 ? 0 : c;
    let h: number = Math.imul(hashU32[0]! ^ hashU32[1]!, 0x9e3779b1);
    h = Math.imul(h ^ hashU32[2]! ^ hashU32[3]!, 0x85ebca6b);
    h = Math.imul(h ^ hashU32[4]! ^ hashU32[5]!, 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }

  // Only vertices within a generous ball of some source matter: a path shorter
  // than the radius stays inside the ball of that radius, and the two fixed
  // rings lie within two edges more, which three radii covers. Hash the
  // sources into a flat call-local open-addressing integer-cell table.
  const cell: number = 3 * radius;
  const cellTableSize: number = nextPow2(Math.max(16, totalSources * 2));
  const cellMask: number = cellTableSize - 1;
  const cellHead: Int32Array = new Int32Array(cellTableSize).fill(-1);
  const cellKeyX: Float64Array = new Float64Array(cellTableSize);
  const cellKeyY: Float64Array = new Float64Array(cellTableSize);
  const cellKeyZ: Float64Array = new Float64Array(cellTableSize);
  const srcX: Float64Array = new Float64Array(totalSources);
  const srcY: Float64Array = new Float64Array(totalSources);
  const srcZ: Float64Array = new Float64Array(totalSources);
  const srcReach2: Float64Array = new Float64Array(totalSources);
  const srcNext: Int32Array = new Int32Array(totalSources).fill(-1);
  let srcWrite: number = 0;

  for (let ri: number = 0; ri < regions.length; ++ri) {
    const region = regions[ri]!;
    const reach: number = 3 * region.radius;
    const reach2: number = reach * reach;
    const verts: readonly number[] = region.vertices;
    for (let vi: number = 0; vi < verts.length; ++vi) {
      const v: number = verts[vi]!;
      const off: number = 3 * v;
      const px: number = meshPos[off]!;
      const py: number = meshPos[off + 1]!;
      const pz: number = meshPos[off + 2]!;
      const cx: number = Math.floor(px / cell) + 0;
      const cy: number = Math.floor(py / cell) + 0;
      const cz: number = Math.floor(pz / cell) + 0;
      let slot: number = hashTriple(cx, cy, cz) & cellMask;
      for (;;) {
        const head: number = cellHead[slot]!;
        if (head === -1) {
          cellKeyX[slot] = cx;
          cellKeyY[slot] = cy;
          cellKeyZ[slot] = cz;
          break;
        }
        if (
          cellKeyX[slot] === cx &&
          cellKeyY[slot] === cy &&
          cellKeyZ[slot] === cz
        )
          break;
        slot = (slot + 1) & cellMask;
      }
      const idx: number = srcWrite++;
      srcX[idx] = px;
      srcY[idx] = py;
      srcZ[idx] = pz;
      srcReach2[idx] = reach2;
      srcNext[idx] = cellHead[slot]!;
      cellHead[slot] = idx;
    }
  }

  function near(v: number): boolean {
    const off: number = 3 * v;
    const x: number = meshPos[off]!;
    const y: number = meshPos[off + 1]!;
    const z: number = meshPos[off + 2]!;
    const cx: number = Math.floor(x / cell) + 0;
    const cy: number = Math.floor(y / cell) + 0;
    const cz: number = Math.floor(z / cell) + 0;
    for (let i: number = -1; i <= 1; ++i) {
      const kx: number = cx + i + 0;
      for (let j: number = -1; j <= 1; ++j) {
        const ky: number = cy + j + 0;
        for (let k: number = -1; k <= 1; ++k) {
          const kz: number = cz + k + 0;
          let slot: number = hashTriple(kx, ky, kz) & cellMask;
          for (;;) {
            const head: number = cellHead[slot]!;
            if (head === -1) break;
            if (
              cellKeyX[slot] === kx &&
              cellKeyY[slot] === ky &&
              cellKeyZ[slot] === kz
            ) {
              for (let s: number = head; s !== -1; s = srcNext[s]!) {
                const dx: number = x - srcX[s]!;
                const dy: number = y - srcY[s]!;
                const dz: number = z - srcZ[s]!;
                if (dx * dx + dy * dy + dz * dz < srcReach2[s]!) return true;
              }
              break;
            }
            slot = (slot + 1) & cellMask;
          }
        }
      }
    }
    return false;
  }

  // Coincident vertices read as one: each near vertex's representative is the
  // first near vertex at its exact position, indexed by a flat open-addressing
  // binary64 triple table with a flat Int32Array member list.
  const representative: Int32Array = new Int32Array(count).fill(-1);
  const memberHead: Int32Array = new Int32Array(count).fill(-1);
  const memberNext: Int32Array = new Int32Array(count).fill(-1);

  let posCap: number = Math.max(16, Math.min(count, totalSources * 8));
  let posTableSize: number = nextPow2(posCap * 2);
  let posMask: number = posTableSize - 1;
  let posTable: Int32Array = new Int32Array(posTableSize).fill(-1);
  let posX: Float64Array = new Float64Array(posCap);
  let posY: Float64Array = new Float64Array(posCap);
  let posZ: Float64Array = new Float64Array(posCap);
  let posRep: Int32Array = new Int32Array(posCap);
  let posUnique: number = 0;

  function growPosTable(): void {
    posCap *= 2;
    const nextX: Float64Array = new Float64Array(posCap);
    const nextY: Float64Array = new Float64Array(posCap);
    const nextZ: Float64Array = new Float64Array(posCap);
    const nextRep: Int32Array = new Int32Array(posCap);
    nextX.set(posX);
    nextY.set(posY);
    nextZ.set(posZ);
    nextRep.set(posRep);
    posX = nextX;
    posY = nextY;
    posZ = nextZ;
    posRep = nextRep;
    posTableSize = nextPow2(posCap * 2);
    posMask = posTableSize - 1;
    posTable = new Int32Array(posTableSize).fill(-1);
    for (let u: number = 0; u < posUnique; ++u) {
      let slot: number = hashTriple(posX[u]!, posY[u]!, posZ[u]!) & posMask;
      while (posTable[slot] !== -1) slot = (slot + 1) & posMask;
      posTable[slot] = u;
    }
  }

  for (let v: number = 0; v < count; ++v) {
    if (!near(v)) continue;
    const off: number = 3 * v;
    const x: number = meshPos[off]!;
    const y: number = meshPos[off + 1]!;
    const z: number = meshPos[off + 2]!;
    if (posUnique === posCap || posUnique * 2 >= posTableSize) growPosTable();
    let slot: number = hashTriple(x, y, z) & posMask;
    let rep: number = v;
    for (;;) {
      const existing: number = posTable[slot]!;
      if (existing === -1) {
        const u: number = posUnique++;
        posX[u] = x;
        posY[u] = y;
        posZ[u] = z;
        posRep[u] = v;
        posTable[slot] = u;
        break;
      }
      if (posX[existing] === x && posY[existing] === y && posZ[existing] === z) {
        rep = posRep[existing]!;
        break;
      }
      slot = (slot + 1) & posMask;
    }
    representative[v] = rep;
    memberNext[v] = memberHead[rep]!;
    memberHead[rep] = v;
  }

  // Each representative's neighbours along the edges of the triangles whose
  // three vertices are near, kept in first-met order via flat typed arrays.
  const nbrHead: Int32Array = new Int32Array(count).fill(-1);
  const nbrTail: Int32Array = new Int32Array(count).fill(-1);
  const nbrDeg: Int32Array = new Int32Array(count);
  let nbrCap: number = Math.max(32, posUnique * 8);
  let nbrTo: Int32Array = new Int32Array(nbrCap);
  let nbrNext: Int32Array = new Int32Array(nbrCap);
  let nbrCount: number = 0;

  function link(p: number, q: number): void {
    for (let e: number = nbrHead[p]!; e !== -1; e = nbrNext[e]!)
      if (nbrTo[e] === q) return;
    if (nbrCount === nbrCap) {
      nbrCap *= 2;
      const nextTo: Int32Array = new Int32Array(nbrCap);
      const nextN: Int32Array = new Int32Array(nbrCap);
      nextTo.set(nbrTo);
      nextN.set(nbrNext);
      nbrTo = nextTo;
      nbrNext = nextN;
    }
    const e: number = nbrCount++;
    nbrTo[e] = q;
    nbrNext[e] = -1;
    const tail: number = nbrTail[p]!;
    if (tail === -1) {
      nbrHead[p] = e;
      nbrTail[p] = e;
    } else {
      nbrNext[tail] = e;
      nbrTail[p] = e;
    }
    nbrDeg[p] = nbrDeg[p]! + 1;
  }

  const meshIndices: number[] = mesh.indices;
  for (let t: number = 0; t < meshIndices.length; t += 3) {
    const a: number = representative[meshIndices[t]!]!;
    const b: number = representative[meshIndices[t + 1]!]!;
    const c: number = representative[meshIndices[t + 2]!]!;
    if (a < 0 || b < 0 || c < 0) continue;
    if (a === b || b === c || c === a) continue;
    link(a, b);
    link(b, a);
    link(b, c);
    link(c, b);
    link(c, a);
    link(a, c);
  }

  // Each region along the edges from all its sources at once.
  const freeList: number[] = [];
  const inFree: Uint8Array = new Uint8Array(count);
  const distances: Float64Array<ArrayBuffer> = new Float64Array(count);
  for (let ri: number = 0; ri < regions.length; ++ri) {
    const region = regions[ri]!;
    searchShortestPaths({
      count,
      distances,
      sources: region.vertices.map(
        (v: number): IShortestPathEntry => ({
          node: representative[v]!,
          distance: 0,
        }),
      ),
      edges: (
        v: number,
        offer: (other: number, length: number) => void,
      ): void => {
        const vp: number = 3 * v;
        const vx: number = meshPos[vp]!;
        const vy: number = meshPos[vp + 1]!;
        const vz: number = meshPos[vp + 2]!;
        for (let e: number = nbrHead[v]!; e !== -1; e = nbrNext[e]!) {
          const w: number = nbrTo[e]!;
          const wp: number = 3 * w;
          offer(
            w,
            hypotBinary64(vx - meshPos[wp]!, vy - meshPos[wp + 1]!, vz - meshPos[wp + 2]!),
          );
        }
      },
      limit: region.radius,
      settled: (v: number): void => {
        if (inFree[v]) return;
        inFree[v] = 1;
        freeList.push(v);
      },
    });
  }

  // The two fixed rings: the first holds the fill's position at its rim, the
  // second, with the first, its tangent plane there.
  const inFirst: Uint8Array = new Uint8Array(count);
  const first: number[] = [];
  for (let i: number = 0; i < freeList.length; ++i) {
    const v: number = freeList[i]!;
    for (let e: number = nbrHead[v]!; e !== -1; e = nbrNext[e]!) {
      const w: number = nbrTo[e]!;
      if (inFree[w] === 0 && inFirst[w] === 0) {
        inFirst[w] = 1;
        first.push(w);
      }
    }
  }
  const nFree: number = freeList.length;

  // A region that no rim vertex reaches has no shape to take.
  const held: Uint8Array = new Uint8Array(count);
  const reached: number[] = first.slice();
  for (let i: number = 0; i < reached.length; ++i)
    for (let e: number = nbrHead[reached[i]!]!; e !== -1; e = nbrNext[e]!) {
      const w: number = nbrTo[e]!;
      if (inFree[w] === 0 || held[w] === 1) continue;
      held[w] = 1;
      reached.push(w);
    }
  if (reached.length < first.length + nFree)
    return refuseGeometry(
      "mesh",
      "fairAutoMovieSolidMesh: a region covers its whole component, so no rim holds it",
      { path: "regions", value: regions },
    );
  const nRows: number = nFree + first.length;
  const inSecond: Uint8Array = new Uint8Array(count);
  const second: number[] = [];
  for (let i: number = 0; i < nRows; ++i) {
    const v: number = i < nFree ? freeList[i]! : first[i - nFree]!;
    if (nbrHead[v] === -1)
      return refuseGeometry(
        "mesh",
        "fairAutoMovieSolidMesh: a region covers its whole component, so no rim holds it",
        { path: "regions", value: regions },
      );
    for (let e: number = nbrHead[v]!; e !== -1; e = nbrNext[e]!) {
      const w: number = nbrTo[e]!;
      if (inFree[w] === 0 && inFirst[w] === 0 && inSecond[w] === 0) {
        inSecond[w] = 1;
        second.push(w);
      }
    }
  }
  if (second.length === 0)
    return refuseGeometry(
      "mesh",
      "fairAutoMovieSolidMesh: a region covers its whole component, so no rim holds it",
      { path: "regions", value: regions },
    );

  // Dense local numbering: the regions' vertices first, then the first ring, then the second.
  const nLocal: number = nRows + second.length;
  const order: Int32Array = new Int32Array(nLocal);
  const index: Int32Array = new Int32Array(count).fill(-1);
  for (let i: number = 0; i < nFree; ++i) {
    const v: number = freeList[i]!;
    order[i] = v;
    index[v] = i;
  }
  for (let i: number = 0; i < first.length; ++i) {
    const v: number = first[i]!;
    order[nFree + i] = v;
    index[v] = nFree + i;
  }
  for (let i: number = 0; i < second.length; ++i) {
    const v: number = second[i]!;
    order[nRows + i] = v;
    index[v] = nRows + i;
  }

  // The umbrella's rows at the regions and their first ring.
  const start: Int32Array = new Int32Array(nRows + 1);
  let size: number = 0;
  for (let i: number = 0; i < nRows; ++i) {
    size += nbrDeg[order[i]!]!;
    if (size > 0x7fffffff)
      return refuseGeometry("mesh", "fairing adjacency exceeds signed 32-bit row offsets");
    start[i + 1] = size;
  }
  const column: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < nRows; ++i) {
    let offset: number = start[i]!;
    for (let e: number = nbrHead[order[i]!]!; e !== -1; e = nbrNext[e]!)
      column[offset++] = index[nbrTo[e]!]!;
  }

  // The energy's operator `U^T U`.
  const z: Float64Array = new Float64Array(nLocal);
  function apply(x: Float64Array, out: Float64Array): void {
    for (let i: number = 0; i < nRows; ++i) {
      const s0: number = start[i]!;
      const s1: number = start[i + 1]!;
      let sum: number = -(s1 - s0) * x[i]!;
      for (let k: number = s0; k < s1; ++k) sum += x[column[k]!]!;
      z[i] = sum;
    }
    for (let i: number = 0; i < nFree; ++i) {
      const s0: number = start[i]!;
      const s1: number = start[i + 1]!;
      let sum: number = -(s1 - s0) * z[i]!;
      for (let k: number = s0; k < s1; ++k) sum += z[column[k]!]!;
      out[i] = sum;
    }
  }
  // Its entries between free vertices. A row of `U` holds minus its count of neighbours at the
  // vertex itself and one at each neighbour, and every vertex that a free one meets has such a row.
  const diagonal: Float64Array = new Float64Array(nFree);
  const couplings: IQuadraticEdge[] = [];
  const share: Float64Array = new Float64Array(nFree);
  const met: number[] = [];
  function gather(i: number, row: number, weight: number): void {
    const s0: number = start[row]!;
    const s1: number = start[row + 1]!;
    if (row > i && row < nFree) add(row, -(s1 - s0) * weight);
    for (let k: number = s0; k < s1; ++k)
      if (column[k]! > i && column[k]! < nFree) add(column[k]!, weight);
  }
  function add(j: number, value: number): void {
    if (share[j] === 0) met.push(j);
    share[j]! += value;
  }
  for (let i: number = 0; i < nFree; ++i) {
    const s0: number = start[i]!;
    const s1: number = start[i + 1]!;
    diagonal[i] = (s1 - s0) * (s1 - s0) + (s1 - s0);
    gather(i, i, -(s1 - s0));
    for (let k: number = s0; k < s1; ++k) gather(i, column[k]!, 1);
    for (const j of met) {
      if (share[j] !== 0) couplings.push({ row: i, column: j, value: share[j]! });
      share[j] = 0;
    }
    met.length = 0;
  }

  // One factor gives the displacement of the three coordinates.
  const posAxes: readonly [Float64Array, Float64Array, Float64Array] = [
    new Float64Array(nLocal),
    new Float64Array(nLocal),
    new Float64Array(nLocal),
  ];
  const pxArr: Float64Array = posAxes[0];
  const pyArr: Float64Array = posAxes[1];
  const pzArr: Float64Array = posAxes[2];
  for (let i: number = 0; i < nLocal; ++i) {
    const off: number = 3 * order[i]!;
    pxArr[i] = meshPos[off]!;
    pyArr[i] = meshPos[off + 1]!;
    pzArr[i] = meshPos[off + 2]!;
  }
  const gradient: Float64Array = new Float64Array(nFree);
  const load: Float64Array = new Float64Array(3 * nFree);
  for (const [axis, x] of posAxes.entries()) {
    apply(x, gradient);
    for (let i: number = 0; i < nFree; ++i) load[3 * i + axis] = -gradient[i]!;
  }
  // Every free vertex has a neighbour, so its diagonal is positive and the factor exists.
  const moved: Float64Array = solveSparseLdl(prepareSparseLdl(diagonal, couplings)!, load, 3);
  for (const [axis, x] of posAxes.entries())
    for (let i: number = 0; i < nFree; ++i) x[i]! += moved[3 * i + axis]!;

  // Every coincident member of a moved representative takes its new position.
  for (let i: number = 0; i < nFree; ++i) {
    const nx: number = pxArr[i]!;
    const ny: number = pyArr[i]!;
    const nz: number = pzArr[i]!;
    for (let m: number = memberHead[order[i]!]!; m !== -1; m = memberNext[m]!) {
      const off: number = 3 * m;
      meshPos[off] = nx;
      meshPos[off + 1] = ny;
      meshPos[off + 2] = nz;
    }
  }
  return { success: true, value: nFree };
}

function nextPow2(value: number): number {
  let size: number = 16;
  while (size < value) size <<= 1;
  return size;
}
