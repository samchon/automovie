import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";
import { FWN_BETA2 } from "../fast-winding/FWN_BETA2";
import { FWN_STRIDE } from "../fast-winding/FWN_STRIDE";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { evaluateFastWindingMultipole } from "../fast-winding/evaluateFastWindingMultipole";
import { fillFastWindingBounds } from "../fast-winding/fillFastWindingBounds";
import { refitFastWindingNodes } from "../fast-winding/refitFastWindingNodes";
import { signedSolidAngleTriangle } from "../fast-winding/signedSolidAngleTriangle";
import { STRIDE } from "./STRIDE";
import { createWindingVertexTable } from "./createWindingVertexTable";
import { meshSurfaceRounding } from "./meshSurfaceRounding";
import { onTriangle } from "./onTriangle";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

const EXACT_TRIANGLE_LIMIT: number = 32;
const INV_FOUR_PI: number = 1 / (4 * Math.PI);

/** Classify the point without computing a winding number on the surface. */
export function createMeshWindingQuery(
  mesh: IAutoMovieMesh, classify: true,
): (point: readonly number[]) => Classification;
/**
 * Prepare a reusable generalized winding-number and surface-containment query
 * over a triangle mesh.
 *
 * Small meshes (`<= 32` non-degenerate triangles) use direct Van Oosterom &
 * Strackee (1983) summation; larger meshes use the shared order-2 Fast Winding
 * Number BVH (Barill et al. SIGGRAPH 2018) with BVH-pruned surface tests, plus
 * O(1) AABB exterior rejection whenever the welded mesh has zero open boundary
 * half-edges.
 */
export function createMeshWindingQuery(
  mesh: IAutoMovieMesh,
): (point: readonly number[]) => IAutoMovieMeshWinding;
export function createMeshWindingQuery(
  mesh: IAutoMovieMesh, classify = false,
): (point: readonly number[]) => Classification | IAutoMovieMeshWinding {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Mesh winding queries",
  );
  if (indices.length === 0)
    throw new Error("Mesh winding queries need at least one triangle.");

  // Each kept triangle stores its corners, normal and plane slack in one row.
  const p: ArrayLike<number> = mesh.positions;
  const rounding: number = meshSurfaceRounding(p);
  const rawTriCount: number = indices.length / 3;
  // Preflight table & buffer capacities BEFORE any large allocation (prevents signed <<= 1 wrap past 2^30).
  const initialTableNeed: number = rawTriCount * 4;
  createWindingVertexTable.checkedCapacity(initialTableNeed);
  const maxEntries: number = rawTriCount * STRIDE;
  if (!Number.isSafeInteger(maxEntries))
    throw new RangeError("Mesh winding buffer exceeds representable capacity.");
  const buffer: Float64Array = new Float64Array(maxEntries);
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  let write: number = 0;
  let keptTris: number = 0;

  // Scale-invariant exact binary64 coordinate welding + open-addressed half-edge
  // balance table to detect closed shells for O(1) AABB exterior rejection without
  // falsely collapsing sub-micrometre open meshes.
  const vertCount: number = p.length / 3;
  const weldedVertex: Int32Array | null =
    mesh.indices !== null ? new Int32Array(vertCount).fill(-1) : null;
  const vertTable = createWindingVertexTable(
    initialTableNeed,
    Math.max(16, rawTriCount * 2),
  );

  function exactVertexId(
    vIndex: number,
    rawX: number,
    rawY: number,
    rawZ: number,
  ): number {
    if (weldedVertex !== null) {
      const cached: number = weldedVertex[vIndex]!;
      if (cached !== -1) return cached;
      const id: number = vertTable.intern(rawX, rawY, rawZ);
      weldedVertex[vIndex] = id;
      return id;
    }
    return vertTable.intern(rawX, rawY, rawZ);
  }

  let eCap: number = createWindingVertexTable.checkedCapacity(initialTableNeed);
  let eMask: number = eCap - 1;
  let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
  let eCapArr: number = Math.max(16, rawTriCount * 2);
  let edgeU: Int32Array = new Int32Array(eCapArr);
  let edgeV: Int32Array = new Int32Array(eCapArr);
  let edgeBalance: Int32Array = new Int32Array(eCapArr);
  let edgeCount: number = 0;
  let hasCollapsedEdge: boolean = false;

  function growEdgeArrays(need: number): void {
    const next: number = Math.max(need, eCapArr * 2);
    const nu: Int32Array = new Int32Array(next);
    const nv: Int32Array = new Int32Array(next);
    const nb: Int32Array = new Int32Array(next);
    nu.set(edgeU);
    nv.set(edgeV);
    nb.set(edgeBalance);
    edgeU = nu;
    edgeV = nv;
    edgeBalance = nb;
    eCapArr = next;
  }

  function rehashEdges(): void {
    eCap = createWindingVertexTable.checkedCapacity(eCap * 2);
    eMask = eCap - 1;
    eSlots = new Int32Array(eCap).fill(-1);
    for (let id: number = 0; id < edgeCount; ++id) {
      let slot: number = hashEdgePair(edgeU[id]!, edgeV[id]!) & eMask;
      while (eSlots[slot] !== -1) slot = (slot + 1) & eMask;
      eSlots[slot] = id;
    }
  }

  function recordHalfEdge(u: number, v: number): void {
    if (u === v) return;
    const lo: number = u < v ? u : v;
    const hi: number = u < v ? v : u;
    const sign: number = u < v ? 1 : -1;
    if (edgeCount * 2 >= eCap) rehashEdges();
    let slot: number = hashEdgePair(lo, hi) & eMask;
    for (;;) {
      const id: number = eSlots[slot]!;
      if (id === -1) {
        const nid: number = edgeCount++;
        if (nid >= eCapArr) growEdgeArrays(nid + 1);
        edgeU[nid] = lo;
        edgeV[nid] = hi;
        edgeBalance[nid] = sign;
        eSlots[slot] = nid;
        return;
      }
      if (edgeU[id] === lo && edgeV[id] === hi) {
        edgeBalance[id] = edgeBalance[id]! + sign;
        return;
      }
      slot = (slot + 1) & eMask;
    }
  }

  for (let at: number = 0; at < indices.length; at += 3) {
    const ia: number = indices[at]!;
    const ib: number = indices[at + 1]!;
    const ic: number = indices[at + 2]!;
    const a: number = ia * 3;
    const b: number = ib * 3;
    const c: number = ic * 3;
    const ax: number = p[a]!;
    const ay: number = p[a + 1]!;
    const az: number = p[a + 2]!;
    const bx: number = p[b]!;
    const by: number = p[b + 1]!;
    const bz: number = p[b + 2]!;
    const cx: number = p[c]!;
    const cy: number = p[c + 1]!;
    const cz: number = p[c + 2]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const edgeMax: number = Math.max(
      Math.abs(abx),
      Math.abs(aby),
      Math.abs(abz),
      Math.abs(acx),
      Math.abs(acy),
      Math.abs(acz),
    );
    const edgeScale: number = powerScaleFor(edgeMax);
    const sabx: number = abx * edgeScale;
    const saby: number = aby * edgeScale;
    const sabz: number = abz * edgeScale;
    const sacx: number = acx * edgeScale;
    const sacy: number = acy * edgeScale;
    const sacz: number = acz * edgeScale;
    const nx: number = saby * sacz - sabz * sacy;
    const ny: number = sabz * sacx - sabx * sacz;
    const nz: number = sabx * sacy - saby * sacx;
    const anx: number = nx < 0 ? -nx : nx;
    const any: number = ny < 0 ? -ny : ny;
    const anz: number = nz < 0 ? -nz : nz;
    const maxN: number =
      anx > any ? (anx > anz ? anx : anz) : any > anz ? any : anz;
    const nLen: number =
      maxN === 0
        ? 0
        : maxN > 1e-150 && maxN < 1e150
          ? Math.sqrt(nx * nx + ny * ny + nz * nz)
          : hypotBinary64(nx, ny, nz);
    // A triangle without area covers no solid angle from anywhere.
    if (nLen === 0) continue;
    const unx: number = nx / nLen;
    const uny: number = ny / nLen;
    const unz: number = nz / nLen;
    const pa: number = exactVertexId(ia, ax, ay, az);
    const pb: number = exactVertexId(ib, bx, by, bz);
    const pc: number = exactVertexId(ic, cx, cy, cz);
    if (pa === pb || pb === pc || pc === pa) {
      hasCollapsedEdge = true;
    } else {
      recordHalfEdge(pa, pb);
      recordHalfEdge(pb, pc);
      recordHalfEdge(pc, pa);
    }
    if (ax < minX) minX = ax;
    if (bx < minX) minX = bx;
    if (cx < minX) minX = cx;
    if (ax > maxX) maxX = ax;
    if (bx > maxX) maxX = bx;
    if (cx > maxX) maxX = cx;
    if (ay < minY) minY = ay;
    if (by < minY) minY = by;
    if (cy < minY) minY = cy;
    if (ay > maxY) maxY = ay;
    if (by > maxY) maxY = by;
    if (cy > maxY) maxY = cy;
    if (az < minZ) minZ = az;
    if (bz < minZ) minZ = bz;
    if (cz < minZ) minZ = cz;
    if (az > maxZ) maxZ = az;
    if (bz > maxZ) maxZ = bz;
    if (cz > maxZ) maxZ = cz;
    buffer[write] = ax;
    buffer[write + 1] = ay;
    buffer[write + 2] = az;
    buffer[write + 3] = bx;
    buffer[write + 4] = by;
    buffer[write + 5] = bz;
    buffer[write + 6] = cx;
    buffer[write + 7] = cy;
    buffer[write + 8] = cz;
    buffer[write + 9] = unx;
    buffer[write + 10] = uny;
    buffer[write + 11] = unz;
    buffer[write + 12] = rounding;
    write += STRIDE;
    ++keptTris;
  }

  let isClosed: boolean = keptTris > 0 && edgeCount > 0 && !hasCollapsedEdge;
  if (isClosed) {
    for (let id: number = 0; id < edgeCount; ++id) {
      if (edgeBalance[id] !== 0) {
        isClosed = false;
        break;
      }
    }
  }

  const triangles: Float64Array =
    write === maxEntries ? buffer : buffer.slice(0, write);
  const boxMinX: number = minX - rounding;
  const boxMinY: number = minY - rounding;
  const boxMinZ: number = minZ - rounding;
  const boxMaxX: number = maxX + rounding;
  const boxMaxY: number = maxY + rounding;
  const boxMaxZ: number = maxZ + rounding;

  if (keptTris <= EXACT_TRIANGLE_LIMIT) {
    return (
      point: readonly number[],
    ): Classification | IAutoMovieMeshWinding => {
      if (point.length !== 3)
        throw new Error("Mesh winding queries require XYZ coordinates.");
      const px: number = point[0]!;
      const py: number = point[1]!;
      const pz: number = point[2]!;
      const mayTouch: boolean =
        px >= boxMinX &&
        px <= boxMaxX &&
        py >= boxMinY &&
        py <= boxMaxY &&
        pz >= boxMinZ &&
        pz <= boxMaxZ;
      if (isClosed && !mayTouch) {
        return { winding: 0, surface: false, inside: false };
      }
      let surface: boolean = false;
      let angles: number = 0;
      const len: number = triangles.length;
      // The direct reader still checks surface membership independently.
      // Only the classifier may omit the numeric winding.
      let remote = classify && !isClosed && keptTris > 1;
      if (remote)
        for (let at = 0; at < len; at += STRIDE)
          if (!remoteTriangle(triangles, at, px, py, pz, keptTris)) {
            remote = false;
            break;
          }
      for (let at: number = 0; at < len; at += STRIDE) {
        const ux: number = triangles[at]! - px;
        const uy: number = triangles[at + 1]! - py;
        const uz: number = triangles[at + 2]! - pz;
        const vx: number = triangles[at + 3]! - px;
        const vy: number = triangles[at + 4]! - py;
        const vz: number = triangles[at + 5]! - pz;
        const wx: number = triangles[at + 6]! - px;
        const wy: number = triangles[at + 7]! - py;
        const wz: number = triangles[at + 8]! - pz;
        if (mayTouch && !surface) {
          const nx: number = triangles[at + 9]!;
          const ny: number = triangles[at + 10]!;
          const nz: number = triangles[at + 11]!;
          const slack: number = triangles[at + 12]!;
          const triMax: number = Math.max(
            Math.abs(ux),
            Math.abs(uy),
            Math.abs(uz),
            Math.abs(vx),
            Math.abs(vy),
            Math.abs(vz),
            Math.abs(wx),
            Math.abs(wy),
            Math.abs(wz),
          );
          const triScale: number = powerScaleFor(triMax);
          const sux: number = ux * triScale;
          const suy: number = uy * triScale;
          const suz: number = uz * triScale;
          const planeDot: number = sux * nx + suy * ny + suz * nz;
          const scaledSlack: number = slack * triScale;
          if (
            (planeDot < 0 ? -planeDot : planeDot) <= scaledSlack &&
            onTriangle(
              sux,
              suy,
              suz,
              vx * triScale,
              vy * triScale,
              vz * triScale,
              wx * triScale,
              wy * triScale,
              wz * triScale,
              nx,
              ny,
              nz,
              scaledSlack,
            )
          )
          {
            if (classify) return { surface: true, inside: false };
            surface = true;
          }
        }

        if (remote) continue;
        // Van Oosterom and Strackee: tan(omega / 2) = [u v w] / (|u||v||w| +
        // (u.v)|w| + (u.w)|v| + (v.w)|u|), with u, v, w the corners seen from
        // the point; atan2 keeps the half-angle's quadrant. Exact power-of-two
        // per-corner scaling keeps triple/denominator in normal binary64 range.
        const maxU: number = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz));
        const maxV: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
        const maxW: number = Math.max(Math.abs(wx), Math.abs(wy), Math.abs(wz));
        if (maxU === 0 || maxV === 0 || maxW === 0) continue;
        const ku: number = powerScaleFor(maxU);
        const kv: number = powerScaleFor(maxV);
        const kw: number = powerScaleFor(maxW);
        const sux: number = ux * ku;
        const suy: number = uy * ku;
        const suz: number = uz * ku;
        const svx: number = vx * kv;
        const svy: number = vy * kv;
        const svz: number = vz * kv;
        const swx: number = wx * kw;
        const swy: number = wy * kw;
        const swz: number = wz * kw;
        const triple: number =
          sux * (svy * swz - svz * swy) +
          suy * (svz * swx - svx * swz) +
          suz * (svx * swy - svy * swx);
        const lu: number = Math.sqrt(sux * sux + suy * suy + suz * suz);
        const lv: number = Math.sqrt(svx * svx + svy * svy + svz * svz);
        const lw: number = Math.sqrt(swx * swx + swy * swy + swz * swz);
        const denominator: number =
          lu * lv * lw +
          (sux * svx + suy * svy + suz * svz) * lw +
          (sux * swx + suy * swy + suz * swz) * lv +
          (svx * swx + svy * swy + svz * swz) * lu;
        if (triple !== 0 || denominator <= 0)
          angles += 2 * atan2Binary64(triple, denominator);
      }
      if (remote) return { surface: false, inside: false };
      // Each half-angle lies in [-pi, pi], so the sum itself cannot overflow.
      const winding: number = angles * INV_FOUR_PI;
      return {
        winding,
        surface,
        inside: !surface && Math.abs(winding) >= 0.5,
      };
    };
  }

  const triBounds: Float64Array = new Float64Array(6 * keptTris);
  for (let t: number = 0; t < keptTris; ++t) {
    const row: number = t * STRIDE;
    const ax: number = triangles[row]!;
    const ay: number = triangles[row + 1]!;
    const az: number = triangles[row + 2]!;
    const bx: number = triangles[row + 3]!;
    const by: number = triangles[row + 4]!;
    const bz: number = triangles[row + 5]!;
    const cx: number = triangles[row + 6]!;
    const cy: number = triangles[row + 7]!;
    const cz: number = triangles[row + 8]!;
    const o: number = 6 * t;
    triBounds[o] = Math.min(ax, bx, cx);
    triBounds[o + 1] = Math.min(ay, by, cy);
    triBounds[o + 2] = Math.min(az, bz, cz);
    triBounds[o + 3] = Math.max(ax, bx, cx);
    triBounds[o + 4] = Math.max(ay, by, cy);
    triBounds[o + 5] = Math.max(az, bz, cz);
  }

  const bvh = buildFastWindingBvh(keptTris, triBounds);
  const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
  let fwn: Float64Array | null = null;
  let localSlots: Int32Array | null = null;
  let localPositions: Float64Array | null = null;
  let directions: Float64Array | null = null;
  let stamps: Uint32Array | null = null;
  let queryStamp: number = 0;

  function ensureFwn(): void {
    if (fwn !== null) return;
    // Build deduplicated FWN vertices directly from snapshotted `triangles` so
    // construction allocates no `keptIndices` buffer and the query retains no
    // reference to caller-owned `mesh.positions`.
    const slots: Int32Array = new Int32Array(3 * keptTris);
    const fwnTable = createWindingVertexTable(
      keptTris * 4,
      Math.max(16, keptTris * 2),
    );
    for (let t: number = 0; t < keptTris; ++t) {
      const row: number = t * STRIDE;
      slots[3 * t] = fwnTable.intern(
        triangles[row]!,
        triangles[row + 1]!,
        triangles[row + 2]!,
      );
      slots[3 * t + 1] = fwnTable.intern(
        triangles[row + 3]!,
        triangles[row + 4]!,
        triangles[row + 5]!,
      );
      slots[3 * t + 2] = fwnTable.intern(
        triangles[row + 6]!,
        triangles[row + 7]!,
        triangles[row + 8]!,
      );
    }
    const localCount: number = fwnTable.count;
    const positions: Float64Array = new Float64Array(3 * localCount);
    fwnTable.copyPositions(positions);
    const multipoles: Float64Array = new Float64Array(FWN_STRIDE * bvh.nodeCount);
    const leafTri: Float64Array = new Float64Array(bvh.maxLeafCount * 12);
    refitFastWindingNodes(
      bvh,
      slots,
      positions,
      nodeBounds,
      multipoles,
      leafTri,
    );
    localSlots = slots;
    localPositions = positions;
    fwn = multipoles;
    directions = new Float64Array(3 * localCount);
    stamps = new Uint32Array(localCount);
  }

  if (!isClosed) {
    // Open shells always evaluate the FWN multipole hierarchy.
    ensureFwn();
  } else {
    // Closed shells answer interior/exterior queries with ray crossings and
    // boxes alone; only a rare surface query on a full winding reader builds FWN.
    fillFastWindingBounds(bvh, triBounds, nodeBounds);
  }

  let stack: Int32Array = new Int32Array(64);

  function ensureStack(need: number): void {
    if (need <= stack.length) return;
    let nextLen: number = stack.length * 2;
    while (nextLen < need) nextLen *= 2;
    const next: Int32Array = new Int32Array(nextLen);
    next.set(stack);
    stack = next;
  }

  function unitDirection(
    slots: Int32Array,
    positions: Float64Array,
    dirBuf: Float64Array,
    stampBuf: Uint32Array,
    corner: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const slot: number = slots[corner]!;
    const offset: number = 3 * slot;
    if (stampBuf[slot] === queryStamp) return offset;
    const x: number = positions[offset]! - px;
    const y: number = positions[offset + 1]! - py;
    const z: number = positions[offset + 2]! - pz;
    const d2: number = x * x + y * y + z * z;
    const length: number =
      d2 > 1e-200 && d2 < 1e200 ? Math.sqrt(d2) : hypotBinary64(x, y, z);
    if (length === 0) return -1;
    const inv: number = 1 / length;
    dirBuf[offset] = x * inv;
    dirBuf[offset + 1] = y * inv;
    dirBuf[offset + 2] = z * inv;
    stampBuf[slot] = queryStamp;
    return offset;
  }

  function onSurface(px: number, py: number, pz: number): boolean {
    let sp: number = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node: number = stack[--sp]!;
      const bo: number = 6 * node;
      if (
        px < nodeBounds[bo]! - rounding ||
        px > nodeBounds[bo + 3]! + rounding ||
        py < nodeBounds[bo + 1]! - rounding ||
        py > nodeBounds[bo + 4]! + rounding ||
        pz < nodeBounds[bo + 2]! - rounding ||
        pz > nodeBounds[bo + 5]! + rounding
      ) {
        continue;
      }
      const c: number = bvh.count[node]!;
      if (c > 0) {
        const s: number = bvh.start[node]!;
        for (let k: number = s; k < s + c; ++k) {
          const at: number = bvh.order[k]! * STRIDE;
          const ux: number = triangles[at]! - px;
          const uy: number = triangles[at + 1]! - py;
          const uz: number = triangles[at + 2]! - pz;
          const nx: number = triangles[at + 9]!;
          const ny: number = triangles[at + 10]!;
          const nz: number = triangles[at + 11]!;
          const slack: number = triangles[at + 12]!;
          const vx: number = triangles[at + 3]! - px;
          const vy: number = triangles[at + 4]! - py;
          const vz: number = triangles[at + 5]! - pz;
          const wx: number = triangles[at + 6]! - px;
          const wy: number = triangles[at + 7]! - py;
          const wz: number = triangles[at + 8]! - pz;
          const triMax: number = Math.max(
            Math.abs(ux),
            Math.abs(uy),
            Math.abs(uz),
            Math.abs(vx),
            Math.abs(vy),
            Math.abs(vz),
            Math.abs(wx),
            Math.abs(wy),
            Math.abs(wz),
          );
          const triScale: number = powerScaleFor(triMax);
          const sux: number = ux * triScale;
          const suy: number = uy * triScale;
          const suz: number = uz * triScale;
          const planeDot: number = sux * nx + suy * ny + suz * nz;
          const scaledSlack: number = slack * triScale;
          if (
            (planeDot < 0 ? -planeDot : planeDot) <= scaledSlack &&
            onTriangle(
              sux,
              suy,
              suz,
              vx * triScale,
              vy * triScale,
              vz * triScale,
              wx * triScale,
              wy * triScale,
              wz * triScale,
              nx,
              ny,
              nz,
              scaledSlack,
            )
          ) {
            return true;
          }
        }
      } else {
        ensureStack(sp + 2);
        stack[sp++] = bvh.right[node]!;
        stack[sp++] = bvh.left[node]!;
      }
    }
    return false;
  }

  /**
   * Exact integer winding number on closed meshes via BVH-pruned watertight +X
   * ray crossing with certified exact 2D/3D orientation predicates and
   * Edelsbrunner & Mucke (1990) (+eps, +eps^2) symbolic perturbation.
   * Requires `isClosed && !surface`.
   */
  function closedWinding(px: number, py: number, pz: number): number {
    let sum: number = 0;
    let sp: number = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node: number = stack[--sp]!;
      const bo: number = 6 * node;
      if (
        nodeBounds[bo + 3]! < px ||
        nodeBounds[bo + 1]! > py ||
        nodeBounds[bo + 4]! < py ||
        nodeBounds[bo + 2]! > pz ||
        nodeBounds[bo + 5]! < pz
      ) {
        continue;
      }
      const c: number = bvh.count[node]!;
      if (c > 0) {
        const s: number = bvh.start[node]!;
        for (let k: number = s; k < s + c; ++k) {
          const at: number = bvh.order[k]! * STRIDE;
          const ax: number = triangles[at]!;
          const bx: number = triangles[at + 3]!;
          const cx: number = triangles[at + 6]!;
          if (ax <= px && bx <= px && cx <= px) continue;
          const ay: number = triangles[at + 1]!;
          const az: number = triangles[at + 2]!;
          const by: number = triangles[at + 4]!;
          const bz: number = triangles[at + 5]!;
          const cy: number = triangles[at + 7]!;
          const cz: number = triangles[at + 8]!;
          const side: -1 | 0 | 1 = perturbedEdgeSign(by, bz, cy, cz, py, pz);
          if (
            side === 0 ||
            perturbedEdgeSign(cy, cz, ay, az, py, pz) !== side ||
            perturbedEdgeSign(ay, az, by, bz, py, pz) !== side
          ) {
            continue;
          }
          if (ax > px && bx > px && cx > px) {
            sum += side;
            continue;
          }
          let o3: -1 | 0 | 1 = exactOrient3dSign(
            ax,
            ay,
            az,
            bx,
            by,
            bz,
            cx,
            cy,
            cz,
            px,
            py,
            pz,
          );
          if (o3 === 0) {
            const ny: -1 | 0 | 1 = exactOrient2dSign(bz, bx, cz, cx, az, ax);
            if (ny !== 0) {
              o3 = ny > 0 ? -1 : 1;
            } else {
              const nz: -1 | 0 | 1 = exactOrient2dSign(bx, by, cx, cy, ax, ay);
              o3 = nz > 0 ? -1 : nz < 0 ? 1 : 0;
            }
          }
          if (side * o3 > 0) sum += side;
        }
      } else {
        ensureStack(sp + 2);
        stack[sp++] = bvh.right[node]!;
        stack[sp++] = bvh.left[node]!;
      }
    }
    return sum;
  }

  return (point: readonly number[]): Classification | IAutoMovieMeshWinding => {
    if (point.length !== 3)
      throw new Error("Mesh winding queries require XYZ coordinates.");
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    const mayTouch: boolean =
      px >= boxMinX &&
      px <= boxMaxX &&
      py >= boxMinY &&
      py <= boxMaxY &&
      pz >= boxMinZ &&
      pz <= boxMaxZ;
    if (isClosed && !mayTouch) {
      return { winding: 0, surface: false, inside: false };
    }
    const surface: boolean = mayTouch ? onSurface(px, py, pz) : false;
    if (classify && surface) return { surface, inside: false };
    if (isClosed && !surface) {
      const winding: number = closedWinding(px, py, pz);
      return {
        winding,
        surface: false,
        inside: Math.abs(winding) >= 0.5,
      };
    }

    ensureFwn();
    return sumAngles(px, py, pz, surface, classify && !isClosed);
  };

  function sumAngles(
    px: number, py: number, pz: number, surface: boolean, mayOmit: boolean,
  ): Classification | IAutoMovieMeshWinding {
    const fwnBuf: Float64Array = fwn!;
    const slotsBuf: Int32Array = localSlots!;
    const posBuf: Float64Array = localPositions!;
    const dirBuf: Float64Array = directions!;
    const stampBuf: Uint32Array = stamps!;
    if (++queryStamp > 0xffffffff) {
      stampBuf.fill(0);
      queryStamp = 1;
    }
    let omega: number = 0;
    let magnitude = 0;
    let omitted = false;
    let sp: number = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node: number = stack[--sp]!;
      const fo: number = FWN_STRIDE * node;
      const qx: number = px - fwnBuf[fo + 1]!;
      const qy: number = py - fwnBuf[fo + 2]!;
      const qz: number = pz - fwnBuf[fo + 3]!;
      const q2: number = qx * qx + qy * qy + qz * qz;
      if (q2 > FWN_BETA2 * fwnBuf[fo + 26]!) {
        const contrib: number | null = evaluateFastWindingMultipole(
          fwnBuf,
          fo,
          qx,
          qy,
          qz,
          q2,
        );
        if (contrib !== null) {
          omega += contrib;
          if (mayOmit) magnitude += Math.abs(contrib);
          continue;
        }
      }
      const c: number = bvh.count[node]!;
      if (c > 0) {
        const s: number = bvh.start[node]!;
        for (let k: number = s; k < s + c; ++k) {
          const t: number = bvh.order[k]!;
          if (mayOmit && magnitude < 2 &&
            remoteTriangle(triangles, t * STRIDE, px, py, pz, keptTris)) {
            omitted = true;
            continue;
          }
          const a: number = unitDirection(slotsBuf, posBuf, dirBuf, stampBuf, 3 * t, px, py, pz);
          const b: number = unitDirection(slotsBuf, posBuf, dirBuf, stampBuf, 3 * t + 1, px, py, pz);
          const ci: number = unitDirection(slotsBuf, posBuf, dirBuf, stampBuf, 3 * t + 2, px, py, pz);
          if (a >= 0 && b >= 0 && ci >= 0) {
            const angle = signedSolidAngleTriangle(dirBuf, a, b, ci);
            omega += angle;
            if (mayOmit) magnitude += Math.abs(angle);
          }
        }
      } else {
        ensureStack(sp + 2);
        stack[sp++] = bvh.right[node]!;
        stack[sp++] = bvh.left[node]!;
      }
    }
    if (omitted) {
      // All omitted angles together cost at most one steradian. Include
      // the actual multipoles, even when their signs cancel. Fewer than
      // 2^31 terms inflate this positive sum by less than 1.000001 in
      // either traversal. Three steradians remain strictly below 2 pi.
      if (magnitude < 2) return { surface: false, inside: false };
      return sumAngles(px, py, pz, surface, false);
    }
    const winding: number = omega * INV_FOUR_PI;
    return {
      winding,
      surface,
      inside: !surface && Math.abs(winding) >= 0.5,
    };
  }
}

/**
 * Allocate 1/n steradians per omitted triangle. Let r be the distance
 * to its first corner in the infinity norm and s the greatest component
 * of either incident edge. Area is at most 3s²/2, and the box is at
 * least r-s away. For s/r < 1/16 the flux is below 2(s/r)².
 *
 * The direct formulas use directions with pairwise positive dots here.
 * After division by the product of lengths the denominator exceeds one.
 * The triple product is at most 3(s/r)²/(1-s/r)². Allow a factor of
 * four for the half angle and rounding, plus 4096 eps absolute for the
 * subtractions, normalized products and atan2 near zero. The scale
 * guard keeps squared lengths, reciprocals and triple products in range.
 */
function remoteTriangle(
  data: Float64Array, at: number, x: number, y: number, z: number, total: number,
): boolean {
  const a = data[at]!, b = data[at + 1]!, c = data[at + 2]!;
  const r = Math.max(Math.abs(a - x), Math.abs(b - y), Math.abs(c - z));
  if (!(r > 1e-60 && r < 1e60)) return false;
  const s = Math.max(
    Math.abs(a - data[at + 3]!), Math.abs(b - data[at + 4]!), Math.abs(c - data[at + 5]!),
    Math.abs(a - data[at + 6]!), Math.abs(b - data[at + 7]!), Math.abs(c - data[at + 8]!),
  );
  const ratio = s / r;
  return ratio < 1 / 16 && total * (16 * ratio * ratio + 4096 * Number.EPSILON) < 1;
}

/** Exact sign of `(ax - px) * (by - py) - (ay - py) * (bx - px)` across all finite binary64 inputs. */
function exactOrient2dSign(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
): -1 | 0 | 1 {
  const exact: number = orient2d(ax, ay, bx, by, px, py);
  return exact > 0 ? 1 : exact < 0 ? -1 : 0;
}

/** Exact sign of `orient2d((uy, uz), (vy, vz), (py + eps, pz + eps^2))`. */
function perturbedEdgeSign(
  uy: number,
  uz: number,
  vy: number,
  vz: number,
  py: number,
  pz: number,
): -1 | 0 | 1 {
  const detSign: -1 | 0 | 1 = exactOrient2dSign(uy, uz, vy, vz, py, pz);
  if (detSign !== 0) return detSign;
  if (uz !== vz) return uz > vz ? 1 : -1;
  if (vy !== uy) return vy > uy ? 1 : -1;
  return 0;
}

/** Exact sign of `det([a - p, b - p, c - p])` across all finite binary64 inputs. */
function exactOrient3dSign(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  px: number,
  py: number,
  pz: number,
): -1 | 0 | 1 {
  const exact: number = orient3d(
    ax,
    ay,
    az,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    px,
    py,
    pz,
  );
  return exact > 0 ? 1 : exact < 0 ? -1 : 0;
}

/** Exact power-of-two factor mapping `maxAbs` into `[1, 2]` (or `1` when already safe). */
function powerScaleFor(maxAbs: number): number {
  if (maxAbs === 0 || maxAbs === Infinity) return 1;
  if (maxAbs > 1e-80 && maxAbs < 1e80) return 1;
  const exp: number = decomposeFiniteBinary64(maxAbs).exponent + 52;
  const shift: number = Math.max(-1022, Math.min(1023, -exp));
  return powerOfTwo(shift);
}

function hashEdgePair(u: number, v: number): number {
  return Math.imul(u, 0x9e3779b1) ^ Math.imul(v, 0x85ebca6b);
}

type Classification = Pick<IAutoMovieMeshWinding, "surface" | "inside">;
