import type {
  IAutoMovieMesh,
  IAutoMovieSignedMeshQuery,
  IAutoMovieSignedMeshQueryHit,
  IAutoMovieSignedMeshQueryOptions,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { segmentShare } from "../segment-geometry/segmentShare";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import type { IFlatEdge } from "./IFlatEdge";
import { SignedMeshFeatureError } from "./SignedMeshFeatureError";
import { nextSignedMeshTableCapacity } from "./nextSignedMeshTableCapacity";
import { signedFeatureError } from "./signedFeatureError";
import { spreadFlatNormals } from "./spreadFlatNormals";

/**
 * Compile one oriented surface for repeated signed nearest-point queries.
 *
 * A triangle without area is a segment of its neighbours' edges. It supports no
 * hit, the faces around it meet across it, and the query lists it as `flat`.
 */
export function createSignedMeshQuery(
  mesh: IAutoMovieMesh,
  options?: IAutoMovieSignedMeshQueryOptions,
): IAutoMovieSignedMeshQuery {
  const boundary: IAutoMovieSignedMeshQueryOptions["boundary"] =
    options?.boundary;
  if (boundary !== undefined && boundary !== "open" && boundary !== "closed")
    throw new Error("Signed mesh boundary must be open or closed.");
  const indices: number[] | Uint16Array | Uint32Array = triangleIndicesOf(
    mesh,
    "Signed mesh queries",
  );
  if (indices.length === 0)
    throw new Error("Signed mesh queries need a nonempty surface.");
  // Read each input coordinate once, whatever is measured from it below.
  const corners: Float64Array = Float64Array.from(mesh.positions);
  const vertCount: number = corners.length / 3;
  const near: number = meshWeldDistance(corners);
  let uniqueVerts: number = vertCount;
  let vertices: Int32Array | undefined;
  if (options?.incidence !== "indices") {
    vertices = new Int32Array(vertCount);
    uniqueVerts = 0;
    const vertTableSize: number = nextSignedMeshTableCapacity(
      Math.max(8, vertCount * 2),
    );
    const vertTableMask: number = vertTableSize - 1;
    const vertTable: Int32Array = new Int32Array(vertTableSize).fill(-1);
    const hashF64: Float64Array = new Float64Array(3);
    const hashU32: Uint32Array = new Uint32Array(hashF64.buffer);

    // Compact exact binary64 triples in place. The next unique corner
    // never follows the input row being read, so unread rows stay intact.
    for (let v: number = 0; v < vertCount; ++v) {
      const at: number = 3 * v;
      const x: number = corners[at]!;
      const y: number = corners[at + 1]!;
      const z: number = corners[at + 2]!;
      hashF64[0] = x === 0 ? 0 : x;
      hashF64[1] = y === 0 ? 0 : y;
      hashF64[2] = z === 0 ? 0 : z;
      let h: number = Math.imul(hashU32[0]! ^ hashU32[1]!, 0x9e3779b1);
      h = Math.imul(h ^ hashU32[2]! ^ hashU32[3]!, 0x85ebca6b);
      h = Math.imul(h ^ hashU32[4]! ^ hashU32[5]!, 0xc2b2ae35);
      let slot: number = ((h ^ (h >>> 16)) >>> 0) & vertTableMask;
      let identity: number = -1;
      for (;;) {
        const existing: number = vertTable[slot]!;
        if (existing === -1) {
          identity = uniqueVerts++;
          const dst: number = 3 * identity;
          corners[dst] = x;
          corners[dst + 1] = y;
          corners[dst + 2] = z;
          vertTable[slot] = identity;
          break;
        }
        const src: number = 3 * existing;
        if (
          corners[src] === x &&
          corners[src + 1] === y &&
          corners[src + 2] === z
        ) {
          identity = existing;
          break;
        }
        slot = (slot + 1) & vertTableMask;
      }
      vertices[v] = identity;
    }
  }

  const triCount: number = indices.length / 3;
  const vertRawN: Float64Array = new Float64Array(3 * uniqueVerts);
  const vertUnitN: Float64Array = new Float64Array(3 * uniqueVerts);
  const vertFirstTri: Int32Array = new Int32Array(uniqueVerts).fill(-1);
  const vertTriCount: Int32Array = new Int32Array(uniqueVerts);
  const vertSolid: Uint8Array = new Uint8Array(uniqueVerts);
  const flat: number[] = [];
  const thin: number[] = [];
  const rim: Uint8Array = new Uint8Array(uniqueVerts);

  const triV: Int32Array = new Int32Array(3 * triCount);
  const triE: Int32Array = new Int32Array(3 * triCount);
  const triAB: Float64Array = new Float64Array(3 * triCount);
  const triAC: Float64Array = new Float64Array(3 * triCount);
  const triRawN: Float64Array = new Float64Array(3 * triCount);
  const triU: Float64Array = new Float64Array(3 * triCount);
  const triW: Float64Array = new Float64Array(3 * triCount);
  const triSegLen2: Float64Array = new Float64Array(3 * triCount);

  let edgeCap: number = Math.min(
    3 * triCount,
    Math.max(16, Math.ceil(triCount * 1.6) + 64),
  );
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let edgeDeg: Uint8Array = new Uint8Array(edgeCap);
  let edgeBal: Int8Array = new Int8Array(edgeCap);
  let edgeTri0: Int32Array = new Int32Array(edgeCap).fill(-1);
  let edgeTri1: Int32Array = new Int32Array(edgeCap).fill(-1);
  let edgeRawN: Float64Array = new Float64Array(3 * edgeCap);
  let edgeCount: number = 0;

  let edgeTableSize: number = nextSignedMeshTableCapacity(
    Math.max(8, edgeCap * 2),
  );
  let edgeTableMask: number = edgeTableSize - 1;
  let edgeTable: Int32Array = new Int32Array(edgeTableSize).fill(-1);

  function growEdges(): void {
    const nextCap: number = Math.min(3 * triCount, edgeCap * 2);
    const nextLow: Int32Array = new Int32Array(nextCap);
    nextLow.set(edgeLow);
    edgeLow = nextLow;
    const nextHigh: Int32Array = new Int32Array(nextCap);
    nextHigh.set(edgeHigh);
    edgeHigh = nextHigh;
    const nextDeg: Uint8Array = new Uint8Array(nextCap);
    nextDeg.set(edgeDeg);
    edgeDeg = nextDeg;
    const nextBal: Int8Array = new Int8Array(nextCap);
    nextBal.set(edgeBal);
    edgeBal = nextBal;
    const nextTri0: Int32Array = new Int32Array(nextCap).fill(-1);
    nextTri0.set(edgeTri0);
    edgeTri0 = nextTri0;
    const nextTri1: Int32Array = new Int32Array(nextCap).fill(-1);
    nextTri1.set(edgeTri1);
    edgeTri1 = nextTri1;
    const nextRawN: Float64Array = new Float64Array(3 * nextCap);
    nextRawN.set(edgeRawN);
    edgeRawN = nextRawN;
    edgeCap = nextCap;

    if (edgeCount * 2 >= edgeTableSize) {
      edgeTableSize = nextSignedMeshTableCapacity(edgeTableSize * 2);
      edgeTableMask = edgeTableSize - 1;
      edgeTable = new Int32Array(edgeTableSize).fill(-1);
      for (let e: number = 0; e < edgeCount; ++e) {
        const lo: number = edgeLow[e]!;
        const hi: number = edgeHigh[e]!;
        const mix: number =
          Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b);
        let slot: number = ((mix ^ (mix >>> 16)) >>> 0) & edgeTableMask;
        while (edgeTable[slot] !== -1) slot = (slot + 1) & edgeTableMask;
        edgeTable[slot] = e;
      }
    }
  }

  function findOrInsertEdge(lo: number, hi: number): number {
    if (edgeCount * 2 >= edgeTableSize || edgeCount >= edgeCap) growEdges();
    const mix: number = Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b);
    let slot: number = ((mix ^ (mix >>> 16)) >>> 0) & edgeTableMask;
    for (;;) {
      const existing: number = edgeTable[slot]!;
      if (existing === -1) {
        const id: number = edgeCount++;
        edgeLow[id] = lo;
        edgeHigh[id] = hi;
        edgeTable[slot] = id;
        return id;
      }
      if (edgeLow[existing] === lo && edgeHigh[existing] === hi)
        return existing;
      slot = (slot + 1) & edgeTableMask;
    }
  }

  for (let t: number = 0; t < triCount; ++t) {
    const at: number = 3 * t;
    const i0: number = vertices ? vertices[indices[at]!]! : indices[at]!;
    const i1: number = vertices
      ? vertices[indices[at + 1]!]!
      : indices[at + 1]!;
    const i2: number = vertices
      ? vertices[indices[at + 2]!]!
      : indices[at + 2]!;
    triV[at] = i0;
    triV[at + 1] = i1;
    triV[at + 2] = i2;
    if (i0 === i1 || i1 === i2 || i2 === i0) {
      // The two edges left of it are one, and its neighbours share that one.
      flat.push(t);
      continue;
    }

    const p0: number = 3 * i0;
    const p1: number = 3 * i1;
    const p2: number = 3 * i2;
    const ax: number = corners[p0]!;
    const ay: number = corners[p0 + 1]!;
    const az: number = corners[p0 + 2]!;
    const bx: number = corners[p1]!;
    const by: number = corners[p1 + 1]!;
    const bz: number = corners[p1 + 2]!;
    const cx: number = corners[p2]!;
    const cy: number = corners[p2 + 1]!;
    const cz: number = corners[p2 + 2]!;

    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const bcx: number = cx - bx;
    const bcy: number = cy - by;
    const bcz: number = cz - bz;

    const cnx: number = aby * acz - abz * acy;
    const cny: number = abz * acx - abx * acz;
    const cnz: number = abx * acy - aby * acx;
    const nLen: number = fastHypot3(cnx, cny, cnz);
    const aa: number = abx * abx + aby * aby + abz * abz;
    const bb: number = acx * acx + acy * acy + acz * acz;
    const cc: number = bcx * bcx + bcy * bcy + bcz * bcz;
    const abLen: number =
      aa > 1e-200 && aa < 1e200 ? Math.sqrt(aa) : hypotBinary64(abx, aby, abz);
    const acLen: number =
      bb > 1e-200 && bb < 1e200 ? Math.sqrt(bb) : hypotBinary64(acx, acy, acz);
    const bcLen: number =
      cc > 1e-200 && cc < 1e200 ? Math.sqrt(cc) : hypotBinary64(bcx, bcy, bcz);
    // Own norm can overflow binary64 on large edge cross products.
    if (!(nLen < Infinity) || abLen * acLen * abLen * acLen === Infinity)
      throw new Error(
        `Signed mesh triangle arithmetic must not overflow: triangle ${t}, vertices ${indices.slice(at, at + 3).join(",")}, points ${JSON.stringify([[ax, ay, az], [bx, by, bz], [cx, cy, cz]])}.`,
      );
    // A corner that stands off the longest edge by no more than the mesh's weld
    // distance is a point of that edge.
    const solid: boolean = nLen > near * Math.max(abLen, acLen, bcLen);
    if (!solid) {
      flat.push(t);
      thin.push(t);
    }
    const invNLen: number = solid ? 1 / nLen : 0;
    const rnx: number = cnx * invNLen;
    const rny: number = cny * invNLen;
    const rnz: number = cnz * invNLen;

    triAB[at] = abx;
    triAB[at + 1] = aby;
    triAB[at + 2] = abz;
    triAC[at] = acx;
    triAC[at + 1] = acy;
    triAC[at + 2] = acz;
    triRawN[at] = rnx;
    triRawN[at + 1] = rny;
    triRawN[at + 2] = rnz;
    // Shares along ab and ac of a point of the plane: each is its product with
    // the other edge turned in the plane, over twice the triangle's area.
    triU[at] = (acy * rnz - acz * rny) * invNLen;
    triU[at + 1] = (acz * rnx - acx * rnz) * invNLen;
    triU[at + 2] = (acx * rny - acy * rnx) * invNLen;
    triW[at] = (rny * abz - rnz * aby) * invNLen;
    triW[at + 1] = (rnz * abx - rnx * abz) * invNLen;
    triW[at + 2] = (rnx * aby - rny * abx) * invNLen;

    // For a solid triangle, |ab x ac| = |bc x (-ab)| = |(-ac) x (-bc)| = nLen.
    // Evaluate only the two angles opposite the shorter edges via atan2Binary64
    // and derive the largest angle (>= pi/3) as pi - smallA - smallB.
    if (solid) {
      let ang0: number;
      let ang1: number;
      let ang2: number;
      if (cc >= aa && cc >= bb) {
        ang1 = atan2Binary64(nLen, -(abx * bcx + aby * bcy + abz * bcz));
        ang2 = atan2Binary64(nLen, acx * bcx + acy * bcy + acz * bcz);
        ang0 = Math.PI - ang1 - ang2;
      } else if (bb >= aa) {
        ang0 = atan2Binary64(nLen, abx * acx + aby * acy + abz * acz);
        ang2 = atan2Binary64(nLen, acx * bcx + acy * bcy + acz * bcz);
        ang1 = Math.PI - ang0 - ang2;
      } else {
        ang0 = atan2Binary64(nLen, abx * acx + aby * acy + abz * acz);
        ang1 = atan2Binary64(nLen, -(abx * bcx + aby * bcy + abz * bcz));
        ang2 = Math.PI - ang0 - ang1;
      }

      vertRawN[p0] = vertRawN[p0]! + rnx * ang0;
      vertRawN[p0 + 1] = vertRawN[p0 + 1]! + rny * ang0;
      vertRawN[p0 + 2] = vertRawN[p0 + 2]! + rnz * ang0;
      vertRawN[p1] = vertRawN[p1]! + rnx * ang1;
      vertRawN[p1 + 1] = vertRawN[p1 + 1]! + rny * ang1;
      vertRawN[p1 + 2] = vertRawN[p1 + 2]! + rnz * ang1;
      vertRawN[p2] = vertRawN[p2]! + rnx * ang2;
      vertRawN[p2 + 1] = vertRawN[p2 + 1]! + rny * ang2;
      vertRawN[p2 + 2] = vertRawN[p2 + 2]! + rnz * ang2;

      vertSolid[i0] = 1;
      vertSolid[i1] = 1;
      vertSolid[i2] = 1;
    }
    if (vertFirstTri[i0] === -1) vertFirstTri[i0] = t;
    vertTriCount[i0] = vertTriCount[i0]! + 1;
    if (vertFirstTri[i1] === -1) vertFirstTri[i1] = t;
    vertTriCount[i1] = vertTriCount[i1]! + 1;
    if (vertFirstTri[i2] === -1) vertFirstTri[i2] = t;
    vertTriCount[i2] = vertTriCount[i2]! + 1;

    triSegLen2[at] = aa;
    triSegLen2[at + 1] = cc;
    triSegLen2[at + 2] = bb;

    const e0: number = findOrInsertEdge(i0 < i1 ? i0 : i1, i0 < i1 ? i1 : i0);
    const e1: number = findOrInsertEdge(i1 < i2 ? i1 : i2, i1 < i2 ? i2 : i1);
    const e2: number = findOrInsertEdge(i2 < i0 ? i2 : i0, i2 < i0 ? i0 : i2);
    triE[at] = e0;
    triE[at + 1] = e1;
    triE[at + 2] = e2;

    // Edge 0: i0 -> i1
    const e0Off: number = 3 * e0;
    edgeRawN[e0Off] = edgeRawN[e0Off]! + rnx;
    edgeRawN[e0Off + 1] = edgeRawN[e0Off + 1]! + rny;
    edgeRawN[e0Off + 2] = edgeRawN[e0Off + 2]! + rnz;
    if (edgeDeg[e0]! < 3) edgeDeg[e0] = edgeDeg[e0]! + 1;
    edgeBal[e0] = edgeBal[e0]! + (i0 < i1 ? 1 : -1);
    if (edgeTri0[e0] === -1) edgeTri0[e0] = t;
    else if (edgeTri1[e0] === -1) edgeTri1[e0] = t;

    // Edge 1: i1 -> i2
    const e1Off: number = 3 * e1;
    edgeRawN[e1Off] = edgeRawN[e1Off]! + rnx;
    edgeRawN[e1Off + 1] = edgeRawN[e1Off + 1]! + rny;
    edgeRawN[e1Off + 2] = edgeRawN[e1Off + 2]! + rnz;
    if (edgeDeg[e1]! < 3) edgeDeg[e1] = edgeDeg[e1]! + 1;
    edgeBal[e1] = edgeBal[e1]! + (i1 < i2 ? 1 : -1);
    if (edgeTri0[e1] === -1) edgeTri0[e1] = t;
    else if (edgeTri1[e1] === -1) edgeTri1[e1] = t;

    // Edge 2: i2 -> i0
    const e2Off: number = 3 * e2;
    edgeRawN[e2Off] = edgeRawN[e2Off]! + rnx;
    edgeRawN[e2Off + 1] = edgeRawN[e2Off + 1]! + rny;
    edgeRawN[e2Off + 2] = edgeRawN[e2Off + 2]! + rnz;
    if (edgeDeg[e2]! < 3) edgeDeg[e2] = edgeDeg[e2]! + 1;
    edgeBal[e2] = edgeBal[e2]! + (i2 < i0 ? 1 : -1);
    if (edgeTri0[e2] === -1) edgeTri0[e2] = t;
    else if (edgeTri1[e2] === -1) edgeTri1[e2] = t;
  }

  if (flat.length === triCount) throw signedFeatureError();
  const flatEdges: Map<number, IFlatEdge> | undefined =
    thin.length === 0
      ? undefined
      : spreadFlatNormals({
          flat: thin,
          near,
          corners,
          triV,
          triE,
          edgeLow,
          edgeHigh,
          edgeTri0,
          edgeTri1,
          triRawN,
          vertRawN,
        });

  const open: boolean = boundary === "open";
  const edgeUnitN: Float64Array = new Float64Array(3 * edgeCount);
  for (let e: number = 0; e < edgeCount; ++e) {
    const deg: number = edgeDeg[e]!;
    if (
      deg > 2 ||
      (deg === 2 && edgeBal[e] !== 0) ||
      (deg === 1 && !open)
    )
      throw new SignedMeshFeatureError(
        open
          ? "Signed sheet queries require singly or oppositely paired edges."
          : "Signed mesh queries require paired oppositely wound edges.",
      );
    if (deg === 1) {
      rim[edgeLow[e]!] = 1;
      rim[edgeHigh[e]!] = 1;
    }
    if (flatEdges?.has(e)) continue;
    const off: number = 3 * e;
    const rx: number = edgeRawN[off]!;
    const ry: number = edgeRawN[off + 1]!;
    const rz: number = edgeRawN[off + 2]!;
    const len: number = fastHypot3(rx, ry, rz);
    if (len <= 0 || len === Infinity) throw signedFeatureError();
    const invLen: number = 1 / len;
    edgeUnitN[off] = rx * invLen;
    edgeUnitN[off + 1] = ry * invLen;
    edgeUnitN[off + 2] = rz * invLen;
  }

  // Zero-allocation O(V + F) single-fan check via opposite half-edge walk.
  for (let v: number = 0; v < uniqueVerts; ++v) {
    const total: number = vertTriCount[v]!;
    if (total === 0) continue;
    const startTri: number = vertFirstTri[v]!;
    let visited: number = 1;
    let closedFan: boolean = false;
    let curr: number = startTri;
    for (;;) {
      const base: number = 3 * curr;
      const c: number = triV[base] === v ? 0 : triV[base + 1] === v ? 1 : 2;
      const eOut: number = triE[base + c]!;
      if (edgeDeg[eOut] !== 2) break;
      const next: number = edgeTri0[eOut] === curr
        ? edgeTri1[eOut]!
        : edgeTri0[eOut]!;
      if (next === startTri) {
        closedFan = true;
        break;
      }
      curr = next;
      visited++;
      if (visited > total) break;
    }
    if (!closedFan) {
      curr = startTri;
      for (;;) {
        const base: number = 3 * curr;
        const c: number = triV[base] === v ? 0 : triV[base + 1] === v ? 1 : 2;
        const eIn: number = triE[base + (c === 0 ? 2 : c - 1)]!;
        if (edgeDeg[eIn] !== 2) break;
        const next: number = edgeTri0[eIn] === curr
          ? edgeTri1[eIn]!
          : edgeTri0[eIn]!;
        if (next === startTri) break;
        curr = next;
        visited++;
        if (visited > total) break;
      }
    }
    if (visited !== total)
      throw new SignedMeshFeatureError(
        "A signed mesh vertex cannot join disconnected surface fans.",
      );
    // No hit rests on a vertex that only triangles without area use.
    if (vertSolid[v] === 0) continue;
    const off: number = 3 * v;
    const rx: number = vertRawN[off]!;
    const ry: number = vertRawN[off + 1]!;
    const rz: number = vertRawN[off + 2]!;
    const len: number = fastHypot3(rx, ry, rz);
    if (len <= 0 || len === Infinity) throw signedFeatureError();
    const invLen: number = 1 / len;
    vertUnitN[off] = rx * invLen;
    vertUnitN[off + 1] = ry * invLen;
    vertUnitN[off + 2] = rz * invLen;
  }

  // Triangles without area stay out of the search; its order names the rest.
  let bvhIndices: Int32Array = triV;
  let solids: Int32Array | null = null;
  if (flat.length > 0) {
    const isFlat: Uint8Array = new Uint8Array(triCount);
    for (let k: number = 0; k < flat.length; ++k) isFlat[flat[k]!] = 1;
    const solidCount: number = triCount - flat.length;
    solids = new Int32Array(solidCount);
    bvhIndices = new Int32Array(3 * solidCount);
    let dst: number = 0;
    for (let t: number = 0; t < triCount; ++t) {
      if (isFlat[t] === 1) continue;
      solids[dst] = t;
      const src: number = 3 * t;
      const out: number = 3 * dst;
      bvhIndices[out] = triV[src]!;
      bvhIndices[out + 1] = triV[src + 1]!;
      bvhIndices[out + 2] = triV[src + 2]!;
      ++dst;
    }
  }
  const bvh: IRayHierarchy = buildRayHierarchy(
    corners.subarray(0, 3 * uniqueVerts),
    bvhIndices,
  );
  const bvhBox: Float64Array = bvh.box;
  const bvhCorner: Float64Array = bvh.corner;
  const leftChild: Int32Array = bvh.leftChild;
  const rightChild: Int32Array = bvh.rightChild;
  const first: Int32Array = bvh.first;
  const span: Int32Array = bvh.span;
  const order: Int32Array = bvh.order;
  if (solids !== null) {
    for (let k: number = 0; k < order.length; ++k)
      order[k] = solids[order[k]!]!;
  }
  const rootLowX: number = bvhBox[0]!;
  const rootLowY: number = bvhBox[1]!;
  const rootLowZ: number = bvhBox[2]!;
  const rootHighX: number = bvhBox[3]!;
  const rootHighY: number = bvhBox[4]!;
  const rootHighZ: number = bvhBox[5]!;

  let recent: number = -1;
  let sharedStackCap: number = 128;
  let sharedNodeStack: Int32Array = new Int32Array(sharedStackCap);
  let sharedDistStack: Float64Array = new Float64Array(sharedStackCap);
  let queryInUse: boolean = false;

  function boxDistance2(
    boxes: Float64Array,
    offset: number,
    px: number,
    py: number,
    pz: number,
    cutoff: number,
  ): number {
    const x0: number = boxes[offset]!;
    const x1: number = boxes[offset + 3]!;
    const dx: number = px < x0 ? x0 - px : px > x1 ? px - x1 : 0;
    const xx: number = dx * dx;
    if (xx > cutoff) return xx;
    const y0: number = boxes[offset + 1]!;
    const y1: number = boxes[offset + 4]!;
    const dy: number = py < y0 ? y0 - py : py > y1 ? py - y1 : 0;
    const xy: number = xx + dy * dy;
    if (xy > cutoff) return xy;
    const z0: number = boxes[offset + 2]!;
    const z1: number = boxes[offset + 5]!;
    const dz: number = pz < z0 ? z0 - pz : pz > z1 ? pz - z1 : 0;
    return xy + dz * dz;
  }

  function read(point: readonly number[]): IAutoMovieSignedMeshQueryHit {
    if (point.length !== 3)
      throw new Error("Signed mesh queries require XYZ coordinates.");
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    const ex: number = Math.max(
      Math.abs(px - rootLowX),
      Math.abs(px - rootHighX),
    );
    const ey: number = Math.max(
      Math.abs(py - rootLowY),
      Math.abs(py - rootHighY),
    );
    const ez: number = Math.max(
      Math.abs(pz - rootLowZ),
      Math.abs(pz - rootHighZ),
    );
    const extent2: number = ex * ex + ey * ey + ez * ez;
    // A finite query far from the mesh can overflow its squared extent.
    if (extent2 === Infinity)
      throw new Error("Signed mesh query arithmetic must remain finite.");

    let bestDist2: number = Infinity;
    let bestTri: number = Infinity;
    let bestFeature: IAutoMovieSignedMeshQueryHit["feature"] = "face";
    let bestBoundary: boolean = false;
    let bestPx: number = 0;
    let bestPy: number = 0;
    let bestPz: number = 0;
    // 0 = face, 1 = edge, 2 = vertex
    let bestNormalKind: number = -1;
    let bestNormalIdx: number = -1;

    function considerTri(t: number): void {
      const at: number = 3 * t;
      const nx: number = triRawN[at]!;
      const ny: number = triRawN[at + 1]!;
      const nz: number = triRawN[at + 2]!;
      const i0: number = triV[at]!;
      const p0: number = 3 * i0;
      const ax: number = corners[p0]!;
      const ay: number = corners[p0 + 1]!;
      const az: number = corners[p0 + 2]!;
      const offset: number = (px - ax) * nx + (py - ay) * ny + (pz - az) * nz;
      const offset2: number = offset * offset;
      // Plane distance is a strict lower bound on distance to any point on the
      // triangle (face, edge, or vertex); slack guards binary64 ties.
      if (offset2 > bestDist2 * (1 + 1e-12)) return;
      const qx: number = px - offset * nx;
      const qy: number = py - offset * ny;
      const qz: number = pz - offset * nz;
      const vx: number = qx - ax;
      const vy: number = qy - ay;
      const vz: number = qz - az;
      const u: number =
        vx * triU[at]! + vy * triU[at + 1]! + vz * triU[at + 2]!;
      const w: number =
        vx * triW[at]! + vy * triW[at + 1]! + vz * triW[at + 2]!;
      if (u > 0 && w > 0 && u + w < 1) {
        if (offset2 < bestDist2 || (offset2 === bestDist2 && t < bestTri)) {
          bestDist2 = offset2;
          bestTri = t;
          bestFeature = "face";
          bestBoundary = false;
          bestPx = qx;
          bestPy = qy;
          bestPz = qz;
          bestNormalKind = 0;
          bestNormalIdx = t;
        }
        return;
      }

      const abx: number = triAB[at]!;
      const aby: number = triAB[at + 1]!;
      const abz: number = triAB[at + 2]!;
      const acx: number = triAC[at]!;
      const acy: number = triAC[at + 1]!;
      const acz: number = triAC[at + 2]!;
      const i1: number = triV[at + 1]!;
      const i2: number = triV[at + 2]!;
      const p1: number = 3 * i1;
      const p2: number = 3 * i2;
      const bx: number = corners[p1]!;
      const by: number = corners[p1 + 1]!;
      const bz: number = corners[p1 + 2]!;
      const cx: number = corners[p2]!;
      const cy: number = corners[p2 + 1]!;
      const cz: number = corners[p2 + 2]!;

      // Unrolled 3-segment projection (i0->i1, i1->i2, i2->i0) preserving
      // exact tie-breaking order.
      // Segment 0: i0 -> i1 (direction ab, len2 = triSegLen2[at])
      const r0: number = segmentShare(
        (px - ax) * abx + (py - ay) * aby + (pz - az) * abz,
        triSegLen2[at]!,
      );
      let hitX: number = ax + r0 * abx;
      let hitY: number = ay + r0 * aby;
      let hitZ: number = az + r0 * abz;
      let dx: number = px - hitX;
      let dy: number = py - hitY;
      let dz: number = pz - hitZ;
      let nearest: number = dx * dx + dy * dy + dz * dz;
      let hitKind: number;
      let hitIdx: number;
      let hitFeature: IAutoMovieSignedMeshQueryHit["feature"];
      let hitBoundary: boolean;
      if (r0 === 0) {
        hitKind = 2;
        hitIdx = i0;
        hitFeature = "vertex";
        hitBoundary = rim[i0] === 1;
      } else if (r0 === 1) {
        hitKind = 2;
        hitIdx = i1;
        hitFeature = "vertex";
        hitBoundary = rim[i1] === 1;
      } else {
        const eId: number = triE[at]!;
        hitKind = 1;
        hitIdx = eId;
        hitFeature = "edge";
        hitBoundary = edgeDeg[eId] === 1;
      }

      // Segment 1: i1 -> i2
      const bcx: number = cx - bx;
      const bcy: number = cy - by;
      const bcz: number = cz - bz;
      const r1: number = segmentShare(
        (px - bx) * bcx + (py - by) * bcy + (pz - bz) * bcz,
        triSegLen2[at + 1]!,
      );
      const rx1: number = bx + r1 * bcx;
      const ry1: number = by + r1 * bcy;
      const rz1: number = bz + r1 * bcz;
      dx = px - rx1;
      dy = py - ry1;
      dz = pz - rz1;
      const d21: number = dx * dx + dy * dy + dz * dz;
      if (d21 < nearest) {
        nearest = d21;
        hitX = rx1;
        hitY = ry1;
        hitZ = rz1;
        if (r1 === 0) {
          hitKind = 2;
          hitIdx = i1;
          hitFeature = "vertex";
          hitBoundary = rim[i1] === 1;
        } else if (r1 === 1) {
          hitKind = 2;
          hitIdx = i2;
          hitFeature = "vertex";
          hitBoundary = rim[i2] === 1;
        } else {
          const eId: number = triE[at + 1]!;
          hitKind = 1;
          hitIdx = eId;
          hitFeature = "edge";
          hitBoundary = edgeDeg[eId] === 1;
        }
      }

      // Segment 2: i2 -> i0 (direction -ac)
      const r2: number = segmentShare(
        (px - cx) * -acx + (py - cy) * -acy + (pz - cz) * -acz,
        triSegLen2[at + 2]!,
      );
      const rx2: number = cx - r2 * acx;
      const ry2: number = cy - r2 * acy;
      const rz2: number = cz - r2 * acz;
      dx = px - rx2;
      dy = py - ry2;
      dz = pz - rz2;
      const d22: number = dx * dx + dy * dy + dz * dz;
      if (d22 < nearest) {
        nearest = d22;
        hitX = rx2;
        hitY = ry2;
        hitZ = rz2;
        if (r2 === 0) {
          hitKind = 2;
          hitIdx = i2;
          hitFeature = "vertex";
          hitBoundary = rim[i2] === 1;
        } else if (r2 === 1) {
          hitKind = 2;
          hitIdx = i0;
          hitFeature = "vertex";
          hitBoundary = rim[i0] === 1;
        } else {
          const eId: number = triE[at + 2]!;
          hitKind = 1;
          hitIdx = eId;
          hitFeature = "edge";
          hitBoundary = edgeDeg[eId] === 1;
        }
      }

      if (nearest < bestDist2 || (nearest === bestDist2 && t < bestTri)) {
        bestDist2 = nearest;
        bestTri = t;
        bestFeature = hitFeature;
        bestBoundary = hitBoundary;
        bestPx = hitX;
        bestPy = hitY;
        bestPz = hitZ;
        bestNormalKind = hitKind;
        bestNormalIdx = hitIdx;
      }
    }

    const seed: number = recent;
    if (seed >= 0) considerTri(seed);

    const ownStack: boolean = queryInUse;
    if (!ownStack) queryInUse = true;
    try {
      let stackCap: number = ownStack ? 128 : sharedStackCap;
      let nodeStack: Int32Array = ownStack
        ? new Int32Array(stackCap)
        : sharedNodeStack;
      let distStack: Float64Array = ownStack
        ? new Float64Array(stackCap)
        : sharedDistStack;
      let top: number = 0;
      const rootDist: number = boxDistance2(bvhBox, 0, px, py, pz, bestDist2);
      if (rootDist <= bestDist2) {
        nodeStack[0] = 0;
        distStack[0] = rootDist;
        top = 1;
      }
      while (top > 0) {
        --top;
        const nodeBound: number = distStack[top]!;
        if (nodeBound > bestDist2) continue;
        const node: number = nodeStack[top]!;
        const left: number = leftChild[node]!;
        if (left < 0) {
          const end: number = first[node]! + span[node]!;
          for (let k: number = first[node]!; k < end; ++k) {
            const tri: number = order[k]!;
            if (tri === seed) continue;
            const cOff: number = 9 * k;
            const x0: number = bvhCorner[cOff]!;
            const x1: number = bvhCorner[cOff + 3]!;
            const x2: number = bvhCorner[cOff + 6]!;
            const minX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
            const maxX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
            const dx: number = px < minX ? minX - px : px > maxX ? px - maxX : 0;
            const xx: number = dx * dx;
            if (xx > bestDist2) continue;
            const y0: number = bvhCorner[cOff + 1]!;
            const y1: number = bvhCorner[cOff + 4]!;
            const y2: number = bvhCorner[cOff + 7]!;
            const minY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
            const maxY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
            const dy: number = py < minY ? minY - py : py > maxY ? py - maxY : 0;
            const xy: number = xx + dy * dy;
            if (xy > bestDist2) continue;
            const z0: number = bvhCorner[cOff + 2]!;
            const z1: number = bvhCorner[cOff + 5]!;
            const z2: number = bvhCorner[cOff + 8]!;
            const minZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
            const maxZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
            const dz: number = pz < minZ ? minZ - pz : pz > maxZ ? pz - maxZ : 0;
            if (xy + dz * dz <= bestDist2) considerTri(tri);
          }
          continue;
        }
        const right: number = rightChild[node]!;
        const leftDist: number = boxDistance2(
          bvhBox,
          6 * left,
          px,
          py,
          pz,
          bestDist2,
        );
        const rightDist: number = boxDistance2(
          bvhBox,
          6 * right,
          px,
          py,
          pz,
          bestDist2,
        );
        if (top + 2 > stackCap) {
          stackCap = nextSignedMeshTableCapacity(stackCap * 2);
          const nextNodes: Int32Array = new Int32Array(stackCap);
          nextNodes.set(nodeStack);
          nodeStack = nextNodes;
          const nextDists: Float64Array = new Float64Array(stackCap);
          nextDists.set(distStack);
          distStack = nextDists;
          if (!ownStack) {
            sharedStackCap = stackCap;
            sharedNodeStack = nodeStack;
            sharedDistStack = distStack;
          }
        }
        // Push farther child first so nearest child pops first.
        if (leftDist <= rightDist) {
          if (rightDist <= bestDist2) {
            nodeStack[top] = right;
            distStack[top] = rightDist;
            ++top;
          }
          if (leftDist <= bestDist2) {
            nodeStack[top] = left;
            distStack[top] = leftDist;
            ++top;
          }
        } else {
          if (leftDist <= bestDist2) {
            nodeStack[top] = left;
            distStack[top] = leftDist;
            ++top;
          }
          if (rightDist <= bestDist2) {
            nodeStack[top] = right;
            distStack[top] = rightDist;
            ++top;
          }
        }
      }
    } finally {
      if (!ownStack) queryInUse = false;
    }

    const distance: number = Math.sqrt(bestDist2);
    if (bestNormalKind < 0)
      throw new Error("Signed mesh query arithmetic must remain finite.");
    let nOff: number = 3 * bestNormalIdx;
    let rawArr: ArrayLike<number> =
      bestNormalKind === 0
        ? triRawN
        : bestNormalKind === 1
          ? edgeRawN
          : vertRawN;
    let unitArr: ArrayLike<number> =
      bestNormalKind === 0
        ? triRawN
        : bestNormalKind === 1
          ? edgeUnitN
          : vertUnitN;
    const beside: IFlatEdge | undefined =
      bestNormalKind === 1 ? flatEdges?.get(bestNormalIdx) : undefined;
    if (beside !== undefined) {
      const low: number = 3 * edgeLow[bestNormalIdx]!;
      const high: number = 3 * edgeHigh[bestNormalIdx]!;
      const tx: number = corners[high]! - corners[low]!;
      const ty: number = corners[high + 1]! - corners[low + 1]!;
      const tz: number = corners[high + 2]! - corners[low + 2]!;
      const share: number = segmentShare(
        (bestPx - corners[low]!) * tx + (bestPy - corners[low + 1]!) * ty + (bestPz - corners[low + 2]!) * tz,
        tx * tx + ty * ty + tz * tz,
      );
      let piece: number = 0;
      while (piece < beside.ends.length && beside.ends[piece]! < share) ++piece;
      nOff = 3 * piece;
      rawArr = beside.raw;
      unitArr = beside.unit;
      bestBoundary = beside.rim[piece]!;
    }
    const signedDistance: number =
      Math.sign(
        (px - bestPx) * rawArr[nOff]! +
        (py - bestPy) * rawArr[nOff + 1]! +
        (pz - bestPz) * rawArr[nOff + 2]!,
      ) * distance;
    // Own signed-distance calculation can overflow binary64 on extreme queries.
    if (Math.abs(signedDistance) === Infinity)
      throw new Error("Signed mesh query arithmetic must remain finite.");
    recent = bestTri;
    return {
      point: [bestPx, bestPy, bestPz],
      normal: [unitArr[nOff]!, unitArr[nOff + 1]!, unitArr[nOff + 2]!],
      distance,
      signedDistance,
      triangle: bestTri,
      feature: bestFeature,
      boundary: bestBoundary,
    };
  }
  return Object.assign(read, { flat });
}

function fastHypot3(x: number, y: number, z: number): number {
  const s: number = x * x + y * y + z * z;
  return s > 1e-200 && s < 1e200 ? Math.sqrt(s) : hypotBinary64(x, y, z);
}
