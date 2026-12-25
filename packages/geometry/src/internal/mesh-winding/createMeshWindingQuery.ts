import type {
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
} from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";
import { FWN_BETA2 } from "../fast-winding/FWN_BETA2";
import { FWN_STRIDE } from "../fast-winding/FWN_STRIDE";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { evaluateFastWindingMultipole } from "../fast-winding/evaluateFastWindingMultipole";
import { refitFastWindingNodes } from "../fast-winding/refitFastWindingNodes";
import { signedSolidAngleTriangle } from "../fast-winding/signedSolidAngleTriangle";
import { STRIDE } from "./STRIDE";
import { meshSurfaceRounding } from "./meshSurfaceRounding";
import { onTriangle } from "./onTriangle";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

const EXACT_TRIANGLE_LIMIT: number = 32;
const INV_FOUR_PI: number = 1 / (4 * Math.PI);
/** Certified Stage-A filter factor (4u = 2 * Number.EPSILON) for 2D orientation. */
const ORIENT2D_FAST_ERR: number = 2 * Number.EPSILON;

function inSafeRange(value: number, lo: number, hi: number): boolean {
  const abs: number = value < 0 ? -value : value;
  return abs === 0 || (abs >= lo && abs <= hi);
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
  const adx: number = ax - px;
  const ady: number = ay - py;
  const bdx: number = bx - px;
  const bdy: number = by - py;
  const left: number = adx * bdy;
  const right: number = ady * bdx;
  const det: number = left - right;
  const absLeft: number = left < 0 ? -left : left;
  const absRight: number = right < 0 ? -right : right;
  const sum: number = absLeft + absRight;
  if (
    Number.isFinite(sum) &&
    (adx === 0 || bdy === 0 || absLeft >= MINIMUM_NORMAL_BINARY64) &&
    (ady === 0 || bdx === 0 || absRight >= MINIMUM_NORMAL_BINARY64) &&
    (det < 0 ? -det : det) > ORIENT2D_FAST_ERR * sum
  ) {
    return det > 0 ? 1 : -1;
  }
  if (
    inSafeRange(ax, 1e-100, 1e100) &&
    inSafeRange(ay, 1e-100, 1e100) &&
    inSafeRange(bx, 1e-100, 1e100) &&
    inSafeRange(by, 1e-100, 1e100) &&
    inSafeRange(px, 1e-100, 1e100) &&
    inSafeRange(py, 1e-100, 1e100)
  ) {
    const exact: number = orient2d(ax, ay, bx, by, px, py);
    return exact > 0 ? 1 : exact < 0 ? -1 : 0;
  }
  return (
    binary64SumProductsSign([
      [ax, by],
      [-ax, py],
      [-px, by],
      [-ay, bx],
      [ay, px],
      [py, bx],
    ]) ?? 0
  );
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
  if (
    inSafeRange(ax, 1e-60, 1e60) &&
    inSafeRange(ay, 1e-60, 1e60) &&
    inSafeRange(az, 1e-60, 1e60) &&
    inSafeRange(bx, 1e-60, 1e60) &&
    inSafeRange(by, 1e-60, 1e60) &&
    inSafeRange(bz, 1e-60, 1e60) &&
    inSafeRange(cx, 1e-60, 1e60) &&
    inSafeRange(cy, 1e-60, 1e60) &&
    inSafeRange(cz, 1e-60, 1e60) &&
    inSafeRange(px, 1e-60, 1e60) &&
    inSafeRange(py, 1e-60, 1e60) &&
    inSafeRange(pz, 1e-60, 1e60)
  ) {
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
  return (
    binary64SumProductsSign([
      [-bx, cy, pz],
      [bx, cz, py],
      [-by, cz, px],
      [by, cx, pz],
      [-bz, cx, py],
      [bz, cy, px],
      [ax, cy, pz],
      [-ax, cz, py],
      [ay, cz, px],
      [-ay, cx, pz],
      [az, cx, py],
      [-az, cy, px],
      [-ax, by, pz],
      [ax, bz, py],
      [-ay, bz, px],
      [ay, bx, pz],
      [-az, bx, py],
      [az, by, px],
      [ax, by, cz],
      [-ax, bz, cy],
      [ay, bz, cx],
      [-ay, bx, cz],
      [az, bx, cy],
      [-az, by, cx],
    ]) ?? 0
  );
}

/** Exact power-of-two factor mapping `maxAbs` into `[1, 2]` (or `1` when already safe). */
function powerScaleFor(maxAbs: number): number {
  if (!(maxAbs > 0) || !Number.isFinite(maxAbs)) return 1;
  if (maxAbs > 1e-80 && maxAbs < 1e80) return 1;
  const exp: number = decomposeFiniteBinary64(maxAbs).exponent + 52;
  const shift: number = Math.max(-1022, Math.min(1023, -exp));
  return powerOfTwo(shift);
}

function hashEdgePair(u: number, v: number): number {
  return Math.imul(u, 0x9e3779b1) ^ Math.imul(v, 0x85ebca6b);
}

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
): (point: readonly number[]) => IAutoMovieMeshWinding {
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
  const maxEntries: number = rawTriCount * STRIDE;
  const buffer: Float64Array = new Float64Array(maxEntries);
  const keptIndices: Int32Array = new Int32Array(indices.length);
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
  const f64View: Float64Array = new Float64Array(1);
  const u32View: Uint32Array = new Uint32Array(f64View.buffer);
  let vCap: number = 16;
  while (vCap < rawTriCount * 4) vCap <<= 1;
  let vMask: number = vCap - 1;
  let vSlots: Int32Array = new Int32Array(vCap).fill(-1);
  let vCapArr: number = Math.max(16, rawTriCount * 2);
  let vertX: Float64Array = new Float64Array(vCapArr);
  let vertY: Float64Array = new Float64Array(vCapArr);
  let vertZ: Float64Array = new Float64Array(vCapArr);
  let vertCount: number = 0;

  function hashCoord(value: number): number {
    f64View[0] = value === 0 ? 0 : value;
    return Math.imul(u32View[0]!, 0x9e3779b1) ^ Math.imul(u32View[1]!, 0x85ebca6b);
  }

  function hashVertex(x: number, y: number, z: number): number {
    return (
      Math.imul(hashCoord(x), 73856093) ^
      Math.imul(hashCoord(y), 19349663) ^
      Math.imul(hashCoord(z), 83492791)
    );
  }

  function growVertArrays(need: number): void {
    const next: number = Math.max(need, vCapArr * 2);
    const nx: Float64Array = new Float64Array(next);
    const ny: Float64Array = new Float64Array(next);
    const nz: Float64Array = new Float64Array(next);
    nx.set(vertX);
    ny.set(vertY);
    nz.set(vertZ);
    vertX = nx;
    vertY = ny;
    vertZ = nz;
    vCapArr = next;
  }

  function rehashVerts(): void {
    vCap <<= 1;
    vMask = vCap - 1;
    vSlots = new Int32Array(vCap).fill(-1);
    for (let id: number = 0; id < vertCount; ++id) {
      let slot: number = hashVertex(vertX[id]!, vertY[id]!, vertZ[id]!) & vMask;
      while (vSlots[slot] !== -1) slot = (slot + 1) & vMask;
      vSlots[slot] = id;
    }
  }

  function exactVertexId(rawX: number, rawY: number, rawZ: number): number {
    const x: number = rawX === 0 ? 0 : rawX;
    const y: number = rawY === 0 ? 0 : rawY;
    const z: number = rawZ === 0 ? 0 : rawZ;
    if (vertCount * 2 >= vCap) rehashVerts();
    let slot: number = hashVertex(x, y, z) & vMask;
    for (;;) {
      const id: number = vSlots[slot]!;
      if (id === -1) {
        const nid: number = vertCount++;
        if (nid >= vCapArr) growVertArrays(nid + 1);
        vertX[nid] = x;
        vertY[nid] = y;
        vertZ[nid] = z;
        vSlots[slot] = nid;
        return nid;
      }
      if (vertX[id] === x && vertY[id] === y && vertZ[id] === z) return id;
      slot = (slot + 1) & vMask;
    }
  }

  let eCap: number = 16;
  while (eCap < rawTriCount * 4) eCap <<= 1;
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
    eCap <<= 1;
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
    const pa: number = exactVertexId(ax, ay, az);
    const pb: number = exactVertexId(bx, by, bz);
    const pc: number = exactVertexId(cx, cy, cz);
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
    keptIndices[3 * keptTris] = ia;
    keptIndices[3 * keptTris + 1] = ib;
    keptIndices[3 * keptTris + 2] = ic;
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
    return (point: readonly number[]): IAutoMovieMeshWinding => {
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
            surface = true;
        }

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
      // Each half-angle lies in [-pi, pi], so the sum itself cannot overflow.
      const winding: number = angles * INV_FOUR_PI;
      return {
        winding,
        surface,
        inside: !surface && Math.abs(winding) >= 0.5,
      };
    };
  }

  // Pack unique referenced vertices into a dense local buffer for the BVH.
  const localSlots: Int32Array = new Int32Array(3 * keptTris);
  const slotOf: Map<number, number> = new Map();
  for (let i: number = 0; i < localSlots.length; ++i) {
    const v: number = keptIndices[i]!;
    let slot: number | undefined = slotOf.get(v);
    if (slot === undefined) {
      slot = slotOf.size;
      slotOf.set(v, slot);
    }
    localSlots[i] = slot;
  }
  const localCount: number = slotOf.size;
  const localPositions: Float64Array = new Float64Array(3 * localCount);
  for (const [v, slot] of slotOf) {
    localPositions[3 * slot] = p[3 * v]!;
    localPositions[3 * slot + 1] = p[3 * v + 1]!;
    localPositions[3 * slot + 2] = p[3 * v + 2]!;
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
  const fwn: Float64Array = new Float64Array(FWN_STRIDE * bvh.nodeCount);
  const leafTri: Float64Array = new Float64Array(bvh.maxLeafCount * 12);
  refitFastWindingNodes(bvh, localSlots, localPositions, nodeBounds, fwn, leafTri);

  let stack: Int32Array = new Int32Array(64);
  const directions: Float64Array = new Float64Array(3 * localCount);
  const stamps: Uint32Array = new Uint32Array(localCount);
  let queryStamp: number = 0;

  function ensureStack(need: number): void {
    if (need <= stack.length) return;
    let nextLen: number = stack.length * 2;
    while (nextLen < need) nextLen *= 2;
    const next: Int32Array = new Int32Array(nextLen);
    next.set(stack);
    stack = next;
  }

  function unitDirection(
    corner: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const slot: number = localSlots[corner]!;
    const offset: number = 3 * slot;
    if (stamps[slot] === queryStamp) return offset;
    const x: number = localPositions[offset]! - px;
    const y: number = localPositions[offset + 1]! - py;
    const z: number = localPositions[offset + 2]! - pz;
    const d2: number = x * x + y * y + z * z;
    const length: number =
      d2 > 1e-200 && d2 < 1e200 ? Math.sqrt(d2) : hypotBinary64(x, y, z);
    if (length === 0) return -1;
    const inv: number = 1 / length;
    directions[offset] = x * inv;
    directions[offset + 1] = y * inv;
    directions[offset + 2] = z * inv;
    stamps[slot] = queryStamp;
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

  return (point: readonly number[]): IAutoMovieMeshWinding => {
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
    if (isClosed && !surface) {
      const winding: number = closedWinding(px, py, pz);
      return {
        winding,
        surface: false,
        inside: Math.abs(winding) >= 0.5,
      };
    }

    if (++queryStamp > 0xffffffff) {
      stamps.fill(0);
      queryStamp = 1;
    }
    let omega: number = 0;
    let sp: number = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node: number = stack[--sp]!;
      const fo: number = FWN_STRIDE * node;
      const qx: number = px - fwn[fo + 1]!;
      const qy: number = py - fwn[fo + 2]!;
      const qz: number = pz - fwn[fo + 3]!;
      const q2: number = qx * qx + qy * qy + qz * qz;
      if (q2 > FWN_BETA2 * fwn[fo + 26]!) {
        const contrib: number | null = evaluateFastWindingMultipole(
          fwn,
          fo,
          qx,
          qy,
          qz,
          q2,
        );
        if (contrib !== null) {
          omega += contrib;
          continue;
        }
      }
      const c: number = bvh.count[node]!;
      if (c > 0) {
        const s: number = bvh.start[node]!;
        for (let k: number = s; k < s + c; ++k) {
          const t: number = bvh.order[k]!;
          const a: number = unitDirection(3 * t, px, py, pz);
          const b: number = unitDirection(3 * t + 1, px, py, pz);
          const ci: number = unitDirection(3 * t + 2, px, py, pz);
          if (a >= 0 && b >= 0 && ci >= 0)
            omega += signedSolidAngleTriangle(directions, a, b, ci);
        }
      } else {
        ensureStack(sp + 2);
        stack[sp++] = bvh.right[node]!;
        stack[sp++] = bvh.left[node]!;
      }
    }
    const winding: number = omega * INV_FOUR_PI;
    return {
      winding,
      surface,
      inside: !surface && Math.abs(winding) >= 0.5,
    };
  };
}
