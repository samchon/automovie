import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { maximumNormalAngle } from "../mesh-topology/maximumNormalAngle";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import type { IHermitePatchCurve } from "./IHermitePatchCurve";
import type { IHermitePatchFace } from "./IHermitePatchFace";
import type { IHermitePatchNetworkInput } from "./IHermitePatchNetworkInput";
import type { IHermitePatchNetworkMesh } from "./IHermitePatchNetworkMesh";
import type { IHermitePatchSide } from "./IHermitePatchSide";

const DEGENERATE_SIN_TOL: number = 1e-12;
const ENDPOINT_WELD_REL_TOL: number = 1e-9;

interface IEndpointSlot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Evaluate a shared-boundary bicubic Hermite-Coons quad patch network.
 *
 * Adjacent patches share exact vertex indices along common non-independent curves
 * and read opposite-signed transverse derivatives from the same curve record so smooth
 * junctions achieve C0 watertightness and G1 tangent continuity by construction. Curves
 * flagged `independentMargin` stay physically distinct even when positions touch.
 */
export function evaluateHermitePatchNetwork(
  input: IHermitePatchNetworkInput,
): IHermitePatchNetworkMesh {
  const { curves, patches, parts } = input;

  // Validate patch dimensions and measure coordinate scale + exact upfront output bounds.
  let coordScale: number = 0;
  let totalCurveSamples: number = 0;
  for (let c: number = 0; c < curves.length; ++c) {
    const curve: IHermitePatchCurve = curves[c]!;
    const pts: readonly AutoMovieVector3Tuple[] = curve.positions;
    if (pts.length < 2) {
      throw new RangeError(`Curve ${c} must contain at least 2 sample points.`);
    }
    if (curve.tangents !== undefined && curve.tangents.length !== pts.length) {
      throw new RangeError(`Curve ${c} tangent count must match position sample count.`);
    }
    totalCurveSamples += pts.length;
    for (let k: number = 0; k < pts.length; ++k) {
      const pt: AutoMovieVector3Tuple = pts[k]!;
      const ax: number = Math.abs(pt[0]);
      const ay: number = Math.abs(pt[1]);
      const az: number = Math.abs(pt[2]);
      if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) {
        throw new RangeError(`Curve ${c} contains non-finite coordinates.`);
      }
      if (ax > coordScale) coordScale = ax;
      if (ay > coordScale) coordScale = ay;
      if (az > coordScale) coordScale = az;
    }
  }

  let maxVerts: number = 0;
  let totalTris: number = 0;
  let totalInteriorVerts: number = 0;
  let maxGridCells: number = 0;
  for (let pIdx: number = 0; pIdx < patches.length; ++pIdx) {
    const patch: IHermitePatchFace = patches[pIdx]!;
    for (const side of [patch.south, patch.north, patch.west, patch.east]) {
      if (
        !Number.isInteger(side.curve) ||
        side.curve < 0 ||
        side.curve >= curves.length
      ) {
        throw new RangeError(`Patch ${pIdx} references out-of-range curve ${side.curve}.`);
      }
    }
    const cols: number = curves[patch.south.curve]!.positions.length;
    const rows: number = curves[patch.west.curve]!.positions.length;
    if (
      cols < 2 ||
      rows < 2 ||
      curves[patch.north.curve]!.positions.length !== cols ||
      curves[patch.east.curve]!.positions.length !== rows
    ) {
      throw new RangeError(`Patch ${pIdx} opposite sides must share sample counts >= 2.`);
    }
    const cells: number = cols * rows;
    if (cells > maxGridCells) maxGridCells = cells;
    maxVerts += cells;
    totalInteriorVerts += (cols - 2) * (rows - 2);
    totalTris += 2 * (cols - 1) * (rows - 1);
  }

  // Scale-relative spatial cell hashing for welding non-independent curve endpoints without
  // collapsing small scales or overflowing MAX_SAFE_INTEGER at large scales.
  const weldTol: number = coordScale >= 1e-290 ? coordScale * ENDPOINT_WELD_REL_TOL : 0;
  const gridCell: number = weldTol > 1e-300 ? weldTol * 2 : 0;
  const endpointBuckets: Map<string, IEndpointSlot[]> = new Map();
  const curvePhysicalIds: Int32Array[] = new Array<Int32Array>(curves.length);
  let nextPhysical: number = 0;

  const findOrAddEndpoint = (pt: AutoMovieVector3Tuple): number => {
    const x: number = pt[0];
    const y: number = pt[1];
    const z: number = pt[2];
    const cx: number = gridCell > 0 ? Math.floor(x / gridCell) : 0;
    const cy: number = gridCell > 0 ? Math.floor(y / gridCell) : 0;
    const cz: number = gridCell > 0 ? Math.floor(z / gridCell) : 0;
    for (let dx: number = -1; dx <= 1; ++dx) {
      for (let dy: number = -1; dy <= 1; ++dy) {
        for (let dz: number = -1; dz <= 1; ++dz) {
          const bucket: IEndpointSlot[] | undefined = endpointBuckets.get(
            `${cx + dx},${cy + dy},${cz + dz}`,
          );
          if (bucket === undefined) continue;
          for (let b: number = 0; b < bucket.length; ++b) {
            const slot: IEndpointSlot = bucket[b]!;
            if (hypotBinary64(x - slot.x, y - slot.y, z - slot.z) <= weldTol) {
              return slot.id;
            }
          }
        }
      }
    }
    const id: number = nextPhysical++;
    const key: string = `${cx},${cy},${cz}`;
    let bucket: IEndpointSlot[] | undefined = endpointBuckets.get(key);
    if (bucket === undefined) {
      bucket = [];
      endpointBuckets.set(key, bucket);
    }
    bucket.push({ id, x, y, z });
    return id;
  };

  for (let c: number = 0; c < curves.length; ++c) {
    const curve: IHermitePatchCurve = curves[c]!;
    const pts: readonly AutoMovieVector3Tuple[] = curve.positions;
    const physIds: Int32Array = new Int32Array(pts.length);
    for (let k: number = 0; k < pts.length; ++k) {
      const isEnd: boolean = k === 0 || k === pts.length - 1;
      physIds[k] = isEnd && !curve.independentMargin
        ? findOrAddEndpoint(pts[k]!)
        : nextPhysical++;
    }
    curvePhysicalIds[c] = physIds;
  }

  // Pre-size flat output buffers directly from curve/patch counts (zero JS array growth/copy).
  const posBuf: Float64Array = new Float64Array(3 * maxVerts);
  const ownBuf: Int32Array = new Int32Array(maxVerts);
  const chartBuf: Float64Array = new Float64Array(2 * maxVerts);
  const physBuf: Int32Array = new Int32Array(maxVerts);
  const outIndices: Uint32Array = new Uint32Array(3 * totalTris);
  const grid: Int32Array = new Int32Array(maxGridCells);

  let vertCount: number = 0;
  let triCursor: number = 0;
  let evaluations: number = 0;

  const pushVertex = (
    x: number,
    y: number,
    z: number,
    owner: number,
    station: number,
    phase: number,
    physicalId: number,
  ): number => {
    const id: number = vertCount++;
    posBuf[3 * id] = x;
    posBuf[3 * id + 1] = y;
    posBuf[3 * id + 2] = z;
    ownBuf[id] = owner;
    chartBuf[2 * id] = station;
    chartBuf[2 * id + 1] = phase;
    physBuf[id] = physicalId;
    return id;
  };

  let maxOwnerId: number = parts.length;
  for (let pIdx: number = 0; pIdx < patches.length; ++pIdx) {
    if (patches[pIdx]!.owner >= maxOwnerId) maxOwnerId = patches[pIdx]!.owner + 1;
  }
  const physicalCount: number = totalCurveSamples + totalInteriorVerts;
  const ownerKey = createMeshEdgeKey(Math.max(1, maxOwnerId, physicalCount));
  const rowByPhysicalOwner: Map<number | string, number> = new Map();
  const getBorderVertex = (
    physicalId: number,
    pt: AutoMovieVector3Tuple,
    owner: number,
    station: number,
    phase: number,
  ): number => {
    const key: number | string = ownerKey(physicalId, owner);
    const existing: number | undefined = rowByPhysicalOwner.get(key);
    if (existing !== undefined) return existing;
    const id: number = pushVertex(pt[0], pt[1], pt[2], owner, station, phase, physicalId);
    rowByPhysicalOwner.set(key, id);
    return id;
  };

  // Track shared-seam edges (physical vertex pair -> incident triangles) and
  // analytic surface-normal pairs along shared physical samples for G1 tangent continuity.
  const edgeKey = createMeshEdgeKey(physicalCount);
  const seamEdgeMap: Map<number | string, { readonly crease: boolean; t0: number; t1: number; count: number }> =
    new Map();
  const seamSampleNormals: Map<number, { readonly crease: boolean; readonly normals: number[] }> =
    new Map();

  const markSeamEdge = (rowA: number, rowB: number, crease: boolean, tri: number): void => {
    const pa: number = physBuf[rowA]!;
    const pb: number = physBuf[rowB]!;
    const lo: number = pa < pb ? pa : pb;
    const hi: number = pa < pb ? pb : pa;
    const key: number | string = edgeKey(lo, hi);
    const slot = seamEdgeMap.get(key);
    if (slot === undefined) {
      seamEdgeMap.set(key, { crease, t0: tri, t1: -1, count: 1 });
    } else {
      if (slot.count === 1) slot.t1 = tri;
      ++slot.count;
    }
  };

  const recordSeamNormal = (
    physicalId: number,
    crease: boolean,
    dux: number,
    duy: number,
    duz: number,
    dvx: number,
    dvy: number,
    dvz: number,
    flipWinding: boolean,
  ): void => {
    const duLen: number = hypotBinary64(dux, duy, duz);
    const dvLen: number = hypotBinary64(dvx, dvy, dvz);
    if (!(duLen > 0 && dvLen > 0)) return;
    let nx: number = duy * dvz - duz * dvy;
    let ny: number = duz * dvx - dux * dvz;
    let nz: number = dux * dvy - duy * dvx;
    if (flipWinding) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const len: number = hypotBinary64(nx, ny, nz);
    if (len <= DEGENERATE_SIN_TOL * duLen * dvLen) return;
    let slot = seamSampleNormals.get(physicalId);
    if (slot === undefined) {
      slot = { crease, normals: [] };
      seamSampleNormals.set(physicalId, slot);
    }
    slot.normals.push(nx / len, ny / len, nz / len);
  };

  const sideIndex = (len: number, reverse: boolean | undefined, k: number): number =>
    reverse ? len - 1 - k : k;

  for (let pIdx: number = 0; pIdx < patches.length; ++pIdx) {
    const patch: IHermitePatchFace = patches[pIdx]!;
    const sSide: IHermitePatchSide = patch.south;
    const nSide: IHermitePatchSide = patch.north;
    const wSide: IHermitePatchSide = patch.west;
    const eSide: IHermitePatchSide = patch.east;

    const sCurve: IHermitePatchCurve = curves[sSide.curve]!;
    const nCurve: IHermitePatchCurve = curves[nSide.curve]!;
    const wCurve: IHermitePatchCurve = curves[wSide.curve]!;
    const eCurve: IHermitePatchCurve = curves[eSide.curve]!;

    const sPtsRaw: readonly AutoMovieVector3Tuple[] = sCurve.positions;
    const nPtsRaw: readonly AutoMovieVector3Tuple[] = nCurve.positions;
    const wPtsRaw: readonly AutoMovieVector3Tuple[] = wCurve.positions;
    const ePtsRaw: readonly AutoMovieVector3Tuple[] = eCurve.positions;

    const sPhysRaw: Int32Array = curvePhysicalIds[sSide.curve]!;
    const nPhysRaw: Int32Array = curvePhysicalIds[nSide.curve]!;
    const wPhysRaw: Int32Array = curvePhysicalIds[wSide.curve]!;
    const ePhysRaw: Int32Array = curvePhysicalIds[eSide.curve]!;

    const cols: number = sPtsRaw.length;
    const rows: number = wPtsRaw.length;

    const sPt = (i: number): AutoMovieVector3Tuple => sPtsRaw[sideIndex(cols, sSide.reverse, i)]!;
    const nPt = (i: number): AutoMovieVector3Tuple => nPtsRaw[sideIndex(cols, nSide.reverse, i)]!;
    const wPt = (j: number): AutoMovieVector3Tuple => wPtsRaw[sideIndex(rows, wSide.reverse, j)]!;
    const ePt = (j: number): AutoMovieVector3Tuple => ePtsRaw[sideIndex(rows, eSide.reverse, j)]!;

    const sTanRaw = sCurve.tangents;
    const nTanRaw = nCurve.tangents;
    const wTanRaw = wCurve.tangents;
    const eTanRaw = eCurve.tangents;
    const sSign: number = sSide.flipTangent ? -1 : 1;
    const nSign: number = nSide.flipTangent ? -1 : 1;
    const wSign: number = wSide.flipTangent ? -1 : 1;
    const eSign: number = eSide.flipTangent ? -1 : 1;

    const sTanComp = (i: number, a: number): number =>
      sTanRaw !== undefined
        ? sSign * sTanRaw[sideIndex(cols, sSide.reverse, i)]![a]!
        : nPt(i)[a]! - sPt(i)[a]!;
    const nTanComp = (i: number, a: number): number =>
      nTanRaw !== undefined
        ? nSign * nTanRaw[sideIndex(cols, nSide.reverse, i)]![a]!
        : nPt(i)[a]! - sPt(i)[a]!;
    const wTanComp = (j: number, a: number): number =>
      wTanRaw !== undefined
        ? wSign * wTanRaw[sideIndex(rows, wSide.reverse, j)]![a]!
        : ePt(j)[a]! - wPt(j)[a]!;
    const eTanComp = (j: number, a: number): number =>
      eTanRaw !== undefined
        ? eSign * eTanRaw[sideIndex(rows, eSide.reverse, j)]![a]!
        : ePt(j)[a]! - wPt(j)[a]!;

    const c00: AutoMovieVector3Tuple = sPt(0);
    const c10: AutoMovieVector3Tuple = sPt(cols - 1);
    const c01: AutoMovieVector3Tuple = nPt(0);
    const c11: AutoMovieVector3Tuple = nPt(cols - 1);

    const tu00x = wTanComp(0, 0), tu00y = wTanComp(0, 1), tu00z = wTanComp(0, 2);
    const tu10x = eTanComp(0, 0), tu10y = eTanComp(0, 1), tu10z = eTanComp(0, 2);
    const tu01x = wTanComp(rows - 1, 0), tu01y = wTanComp(rows - 1, 1), tu01z = wTanComp(rows - 1, 2);
    const tu11x = eTanComp(rows - 1, 0), tu11y = eTanComp(rows - 1, 1), tu11z = eTanComp(rows - 1, 2);
    const tv00x = sTanComp(0, 0), tv00y = sTanComp(0, 1), tv00z = sTanComp(0, 2);
    const tv10x = sTanComp(cols - 1, 0), tv10y = sTanComp(cols - 1, 1), tv10z = sTanComp(cols - 1, 2);
    const tv01x = nTanComp(0, 0), tv01y = nTanComp(0, 1), tv01z = nTanComp(0, 2);
    const tv11x = nTanComp(cols - 1, 0), tv11y = nTanComp(cols - 1, 1), tv11z = nTanComp(cols - 1, 2);

    const [st0, st1] = patch.stationRange;
    const [ph0, ph1] = patch.phaseRange;

    for (let j: number = 0; j < rows; ++j) {
      const v: number = j / (rows - 1);
      const v2: number = v * v;
      const v3: number = v2 * v;
      const hv00: number = 2 * v3 - 3 * v2 + 1;
      const hv10: number = v3 - 2 * v2 + v;
      const hv01: number = -2 * v3 + 3 * v2;
      const hv11: number = v3 - v2;
      const rowOffset: number = j * cols;

      const wj: AutoMovieVector3Tuple = wPt(j);
      const ej: AutoMovieVector3Tuple = ePt(j);
      const wtjx: number = wTanComp(j, 0);
      const wtjy: number = wTanComp(j, 1);
      const wtjz: number = wTanComp(j, 2);
      const etjx: number = eTanComp(j, 0);
      const etjy: number = eTanComp(j, 1);
      const etjz: number = eTanComp(j, 2);

      for (let i: number = 0; i < cols; ++i) {
        const u: number = i / (cols - 1);
        const station: number = st0 + v * (st1 - st0);
        const phase: number = ph0 + u * (ph1 - ph0);

        if (j === 0) {
          grid[rowOffset + i] = getBorderVertex(
            sPhysRaw[sideIndex(cols, sSide.reverse, i)]!,
            sPt(i),
            patch.owner,
            station,
            phase,
          );
          continue;
        }
        if (j === rows - 1) {
          grid[rowOffset + i] = getBorderVertex(
            nPhysRaw[sideIndex(cols, nSide.reverse, i)]!,
            nPt(i),
            patch.owner,
            station,
            phase,
          );
          continue;
        }
        if (i === 0) {
          grid[rowOffset + i] = getBorderVertex(
            wPhysRaw[sideIndex(rows, wSide.reverse, j)]!,
            wj,
            patch.owner,
            station,
            phase,
          );
          continue;
        }
        if (i === cols - 1) {
          grid[rowOffset + i] = getBorderVertex(
            ePhysRaw[sideIndex(rows, eSide.reverse, j)]!,
            ej,
            patch.owner,
            station,
            phase,
          );
          continue;
        }

        const u2: number = u * u;
        const u3: number = u2 * u;
        const hu00: number = 2 * u3 - 3 * u2 + 1;
        const hu10: number = u3 - 2 * u2 + u;
        const hu01: number = -2 * u3 + 3 * u2;
        const hu11: number = u3 - u2;

        const si: AutoMovieVector3Tuple = sPt(i);
        const ni: AutoMovieVector3Tuple = nPt(i);

        const pvx: number = hv00 * si[0] + hv10 * sTanComp(i, 0) + hv01 * ni[0] + hv11 * nTanComp(i, 0);
        const pvy: number = hv00 * si[1] + hv10 * sTanComp(i, 1) + hv01 * ni[1] + hv11 * nTanComp(i, 1);
        const pvz: number = hv00 * si[2] + hv10 * sTanComp(i, 2) + hv01 * ni[2] + hv11 * nTanComp(i, 2);

        const pux: number = hu00 * wj[0] + hu10 * wtjx + hu01 * ej[0] + hu11 * etjx;
        const puy: number = hu00 * wj[1] + hu10 * wtjy + hu01 * ej[1] + hu11 * etjy;
        const puz: number = hu00 * wj[2] + hu10 * wtjz + hu01 * ej[2] + hu11 * etjz;

        // Zero twist-vector bicubic Hermite-Coons bilinear correction.
        const puvx: number =
          hu00 * (hv00 * c00[0] + hv01 * c01[0] + hv10 * tv00x + hv11 * tv01x) +
          hu01 * (hv00 * c10[0] + hv01 * c11[0] + hv10 * tv10x + hv11 * tv11x) +
          hu10 * (hv00 * tu00x + hv01 * tu01x) +
          hu11 * (hv00 * tu10x + hv01 * tu11x);
        const puvy: number =
          hu00 * (hv00 * c00[1] + hv01 * c01[1] + hv10 * tv00y + hv11 * tv01y) +
          hu01 * (hv00 * c10[1] + hv01 * c11[1] + hv10 * tv10y + hv11 * tv11y) +
          hu10 * (hv00 * tu00y + hv01 * tu01y) +
          hu11 * (hv00 * tu10y + hv01 * tu11y);
        const puvz: number =
          hu00 * (hv00 * c00[2] + hv01 * c01[2] + hv10 * tv00z + hv11 * tv01z) +
          hu01 * (hv00 * c10[2] + hv01 * c11[2] + hv10 * tv10z + hv11 * tv11z) +
          hu10 * (hv00 * tu00z + hv01 * tu01z) +
          hu11 * (hv00 * tu10z + hv01 * tu11z);

        ++evaluations;
        grid[rowOffset + i] = pushVertex(
          pux + pvx - puvx,
          puy + pvy - puvy,
          puz + pvz - puvz,
          patch.owner,
          station,
          phase,
          nextPhysical++,
        );
      }
    }

    const southCrease: boolean = Boolean(sCurve.crease);
    const northCrease: boolean = Boolean(nCurve.crease);
    const westCrease: boolean = Boolean(wCurve.crease);
    const eastCrease: boolean = Boolean(eCurve.crease);
    const flipped: boolean = Boolean(patch.flipWinding);

    // Record exact analytic boundary normals (du x dv) along interior curve samples of all 4 borders.
    const uInvScale: number = (cols - 1) * 0.5;
    for (let i: number = 1; i < cols - 1; ++i) {
      const spPrev: AutoMovieVector3Tuple = sPt(i - 1);
      const spNext: AutoMovieVector3Tuple = sPt(i + 1);
      recordSeamNormal(
        sPhysRaw[sideIndex(cols, sSide.reverse, i)]!,
        southCrease,
        (spNext[0] - spPrev[0]) * uInvScale,
        (spNext[1] - spPrev[1]) * uInvScale,
        (spNext[2] - spPrev[2]) * uInvScale,
        sTanComp(i, 0),
        sTanComp(i, 1),
        sTanComp(i, 2),
        flipped,
      );
      const npPrev: AutoMovieVector3Tuple = nPt(i - 1);
      const npNext: AutoMovieVector3Tuple = nPt(i + 1);
      recordSeamNormal(
        nPhysRaw[sideIndex(cols, nSide.reverse, i)]!,
        northCrease,
        (npNext[0] - npPrev[0]) * uInvScale,
        (npNext[1] - npPrev[1]) * uInvScale,
        (npNext[2] - npPrev[2]) * uInvScale,
        nTanComp(i, 0),
        nTanComp(i, 1),
        nTanComp(i, 2),
        flipped,
      );
    }
    const vInvScale: number = (rows - 1) * 0.5;
    for (let j: number = 1; j < rows - 1; ++j) {
      const wpPrev: AutoMovieVector3Tuple = wPt(j - 1);
      const wpNext: AutoMovieVector3Tuple = wPt(j + 1);
      recordSeamNormal(
        wPhysRaw[sideIndex(rows, wSide.reverse, j)]!,
        westCrease,
        wTanComp(j, 0),
        wTanComp(j, 1),
        wTanComp(j, 2),
        (wpNext[0] - wpPrev[0]) * vInvScale,
        (wpNext[1] - wpPrev[1]) * vInvScale,
        (wpNext[2] - wpPrev[2]) * vInvScale,
        flipped,
      );
      const epPrev: AutoMovieVector3Tuple = ePt(j - 1);
      const epNext: AutoMovieVector3Tuple = ePt(j + 1);
      recordSeamNormal(
        ePhysRaw[sideIndex(rows, eSide.reverse, j)]!,
        eastCrease,
        eTanComp(j, 0),
        eTanComp(j, 1),
        eTanComp(j, 2),
        (epNext[0] - epPrev[0]) * vInvScale,
        (epNext[1] - epPrev[1]) * vInvScale,
        (epNext[2] - epPrev[2]) * vInvScale,
        flipped,
      );
    }

    for (let j: number = 0; j < rows - 1; ++j) {
      const rowA: number = j * cols;
      const rowB: number = (j + 1) * cols;
      for (let i: number = 0; i < cols - 1; ++i) {
        const a: number = grid[rowA + i]!;
        const b: number = grid[rowA + i + 1]!;
        const c: number = grid[rowB + i + 1]!;
        const d: number = grid[rowB + i]!;
        const t0: number = triCursor++;
        const t1: number = triCursor++;
        const off0: number = 3 * t0;
        const off1: number = 3 * t1;
        if (flipped) {
          outIndices[off0] = a;
          outIndices[off0 + 1] = c;
          outIndices[off0 + 2] = b;
          outIndices[off1] = a;
          outIndices[off1 + 1] = d;
          outIndices[off1 + 2] = c;
        } else {
          outIndices[off0] = a;
          outIndices[off0 + 1] = b;
          outIndices[off0 + 2] = c;
          outIndices[off1] = a;
          outIndices[off1 + 1] = c;
          outIndices[off1 + 2] = d;
        }
        if (j === 0) markSeamEdge(a, b, southCrease, t0);
        if (j === rows - 2) markSeamEdge(d, c, northCrease, t1);
        if (i === 0) markSeamEdge(a, d, westCrease, t1);
        if (i === cols - 2) markSeamEdge(b, c, eastCrease, t0);
      }
    }
  }

  const outPositions: Float64Array =
    vertCount === maxVerts ? posBuf : posBuf.slice(0, 3 * vertCount);
  const outOwners: Int32Array =
    vertCount === maxVerts ? ownBuf : ownBuf.slice(0, vertCount);
  const outCharts: Float64Array =
    vertCount === maxVerts ? chartBuf : chartBuf.slice(0, 2 * vertCount);
  const outPhysical: Int32Array =
    vertCount === maxVerts ? physBuf : physBuf.slice(0, vertCount);
  const outNormals: Float64Array = new Float64Array(3 * vertCount);
  const triNormals: Float64Array = new Float64Array(3 * totalTris);
  const physNormals: Float64Array = new Float64Array(3 * nextPhysical);
  let foldedFaces: number = 0;

  for (let t: number = 0; t < totalTris; ++t) {
    const ia: number = outIndices[3 * t]!;
    const ib: number = outIndices[3 * t + 1]!;
    const ic: number = outIndices[3 * t + 2]!;
    const ax: number = outPositions[3 * ia]!;
    const ay: number = outPositions[3 * ia + 1]!;
    const az: number = outPositions[3 * ia + 2]!;
    const e1x: number = outPositions[3 * ib]! - ax;
    const e1y: number = outPositions[3 * ib + 1]! - ay;
    const e1z: number = outPositions[3 * ib + 2]! - az;
    const e2x: number = outPositions[3 * ic]! - ax;
    const e2y: number = outPositions[3 * ic + 1]! - ay;
    const e2z: number = outPositions[3 * ic + 2]! - az;
    const e1Len: number = hypotBinary64(e1x, e1y, e1z);
    const e2Len: number = hypotBinary64(e2x, e2y, e2z);
    if (!(e1Len > 0 && e2Len > 0)) {
      ++foldedFaces;
      continue;
    }
    const nx: number = e1y * e2z - e1z * e2y;
    const ny: number = e1z * e2x - e1x * e2z;
    const nz: number = e1x * e2y - e1y * e2x;
    const len: number = hypotBinary64(nx, ny, nz);
    if (len <= DEGENERATE_SIN_TOL * e1Len * e2Len) {
      ++foldedFaces;
      continue;
    }
    triNormals[3 * t] = nx / len;
    triNormals[3 * t + 1] = ny / len;
    triNormals[3 * t + 2] = nz / len;
    const pva: number = outPhysical[ia]!;
    const pvb: number = outPhysical[ib]!;
    const pvc: number = outPhysical[ic]!;
    physNormals[3 * pva]! += nx;
    physNormals[3 * pva + 1]! += ny;
    physNormals[3 * pva + 2]! += nz;
    physNormals[3 * pvb]! += nx;
    physNormals[3 * pvb + 1]! += ny;
    physNormals[3 * pvb + 2]! += nz;
    physNormals[3 * pvc]! += nx;
    physNormals[3 * pvc + 1]! += ny;
    physNormals[3 * pvc + 2]! += nz;
  }
  for (let v: number = 0; v < vertCount; ++v) {
    const pv: number = outPhysical[v]!;
    const nx: number = physNormals[3 * pv]!;
    const ny: number = physNormals[3 * pv + 1]!;
    const nz: number = physNormals[3 * pv + 2]!;
    const len: number = hypotBinary64(nx, ny, nz);
    if (len > 0) {
      outNormals[3 * v] = nx / len;
      outNormals[3 * v + 1] = ny / len;
      outNormals[3 * v + 2] = nz / len;
    }
  }

  const smooth = maximumNormalAngle();
  const crease = maximumNormalAngle();
  const tangent = maximumNormalAngle();
  for (const slot of seamEdgeMap.values())
    if (slot.count === 2)
      (slot.crease ? crease : smooth).include(triNormals, 3 * slot.t0, 3 * slot.t1);
  for (const slot of seamSampleNormals.values()) {
    if (slot.crease) continue;
    const arr: readonly number[] = slot.normals;
    for (let i: number = 0; i < arr.length; i += 3)
      for (let j: number = i + 3; j < arr.length; j += 3)
        tangent.include(arr, i, j);
  }
  const maxSmoothSeamAngleDeg: number = smooth.degrees();
  const maxCreaseSeamAngleDeg: number = crease.degrees();
  const maxSmoothTangentGapDeg: number = tangent.degrees();

  const allocatedBytes: number =
    outPositions.byteLength +
    outNormals.byteLength +
    outIndices.byteLength +
    outOwners.byteLength +
    outCharts.byteLength +
    outPhysical.byteLength +
    triNormals.byteLength;

  return {
    positions: outPositions,
    normals: outNormals,
    indices: outIndices,
    owners: outOwners,
    charts: outCharts,
    physicalVertices: outPhysical,
    parts: [...parts],
    maxSmoothSeamAngleDeg,
    maxSmoothTangentGapDeg,
    maxCreaseSeamAngleDeg,
    foldedFaces,
    evaluations,
    allocatedBytes,
  };
}
