import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { maximumNormalAngle } from "../mesh-topology/maximumNormalAngle";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { separationScale } from "../shape-separation/separationScale";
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
 * Adjacent patches share physical vertices along a common curve and read the
 * same transverse derivatives from it, so a smooth junction with declared
 * derivatives that agree with the crossing curves at its corners has one
 * tangent plane. A side without derivatives uses its own patch's chords.
 * Curves flagged `independentMargin` stay physically distinct even when
 * positions touch.
 */
export function evaluateHermitePatchNetwork(
  input: IHermitePatchNetworkInput,
): IHermitePatchNetworkMesh {
  const { curves, patches, parts } = input;

  // Validate patch dimensions and measure coordinate scale + exact upfront output bounds.
  let coordScale: number = 0;
  let tangentScale: number = 0;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  let totalCurveSamples: number = 0;
  // First sample of each curve in the numbering that identifies seam samples.
  const curveOffsets: Int32Array = new Int32Array(curves.length);
  for (let c: number = 0; c < curves.length; ++c) {
    const curve: IHermitePatchCurve = curves[c]!;
    const pts: readonly AutoMovieVector3Tuple[] = curve.positions;
    if (pts.length < 2) {
      throw new RangeError(`Curve ${c} must contain at least 2 sample points.`);
    }
    if (curve.tangents !== undefined && curve.tangents.length !== pts.length) {
      throw new RangeError(`Curve ${c} tangent count must match position sample count.`);
    }
    curveOffsets[c] = totalCurveSamples;
    totalCurveSamples += pts.length;
    for (let k: number = 0; k < pts.length; ++k) {
      const [x, y, z]: AutoMovieVector3Tuple = pts[k]!;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
      coordScale = Math.max(coordScale, Math.abs(x), Math.abs(y), Math.abs(z));
      const tangent: AutoMovieVector3Tuple | undefined = curve.tangents?.[k];
      if (tangent !== undefined)
        tangentScale = Math.max(
          tangentScale,
          Math.abs(tangent[0]),
          Math.abs(tangent[1]),
          Math.abs(tangent[2]),
        );
    }
  }
  const extent: number =
    curves.length === 0
      ? 0
      : hypotBinary64(maxX - minX, maxY - minY, maxZ - minZ);
  // Coordinates and their differences must not overflow.
  if (coordScale === Infinity || tangentScale === Infinity || extent === Infinity)
    throw new RangeError("Patch curves exceed the representable range.");

  // Welding is relative to the size of the network, not to its place. The
  // second term covers the rounding of coordinates far from the origin.
  const weldTol: number =
    extent * ENDPOINT_WELD_REL_TOL + 4 * Number.EPSILON * coordScale;
  const meets = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
    hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= weldTol;
  const cornerOf = (side: IHermitePatchSide, last: boolean): AutoMovieVector3Tuple => {
    const pts: readonly AutoMovieVector3Tuple[] = curves[side.curve]!.positions;
    return pts[last === Boolean(side.reverse) ? 0 : pts.length - 1]!;
  };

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
    if (
      meets(cornerOf(patch.south, false), cornerOf(patch.west, false)) === false ||
      meets(cornerOf(patch.south, true), cornerOf(patch.east, false)) === false ||
      meets(cornerOf(patch.north, false), cornerOf(patch.west, true)) === false ||
      meets(cornerOf(patch.north, true), cornerOf(patch.east, true)) === false
    ) {
      throw new RangeError(`Patch ${pIdx} sides do not meet at its corners.`);
    }
    const cells: number = cols * rows;
    if (cells > maxGridCells) maxGridCells = cells;
    maxVerts += cells;
    totalInteriorVerts += (cols - 2) * (rows - 2);
    totalTris += 2 * (cols - 1) * (rows - 1);
  }

  // Hash endpoints into cells wider than the tolerance. The rounding term of
  // the tolerance keeps every cell index an exact integer.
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
    // Take the nearest endpoint so the order of the cells decides nothing.
    let nearest: number = -1;
    let nearestDistance: number = Infinity;
    for (let dx: number = -1; dx <= 1; ++dx) {
      for (let dy: number = -1; dy <= 1; ++dy) {
        for (let dz: number = -1; dz <= 1; ++dz) {
          const bucket: IEndpointSlot[] | undefined = endpointBuckets.get(
            `${cx + dx},${cy + dy},${cz + dz}`,
          );
          if (bucket === undefined) continue;
          for (let b: number = 0; b < bucket.length; ++b) {
            const slot: IEndpointSlot = bucket[b]!;
            const distance: number = hypotBinary64(x - slot.x, y - slot.y, z - slot.z);
            if (distance > weldTol) continue;
            if (
              distance < nearestDistance ||
              (distance === nearestDistance && slot.id < nearest)
            ) {
              nearest = slot.id;
              nearestDistance = distance;
            }
          }
        }
      }
    }
    if (nearest >= 0) return nearest;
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
  // boundary normals of both patches at every sample of a shared curve.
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
    sample: number,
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
    if (duLen === 0 || dvLen === 0) return;
    const ux: number = dux / duLen;
    const uy: number = duy / duLen;
    const uz: number = duz / duLen;
    const vx: number = dvx / dvLen;
    const vy: number = dvy / dvLen;
    const vz: number = dvz / dvLen;
    let nx: number = uy * vz - uz * vy;
    let ny: number = uz * vx - ux * vz;
    let nz: number = ux * vy - uy * vx;
    if (flipWinding) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const len: number = hypotBinary64(nx, ny, nz);
    if (len <= DEGENERATE_SIN_TOL) return;
    let slot = seamSampleNormals.get(sample);
    if (slot === undefined) {
      slot = { crease, normals: [] };
      seamSampleNormals.set(sample, slot);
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

    // Record boundary normals (du x dv) at every sample of all four sides. A
    // difference along the curve is central inside and one-sided at an end;
    // only its direction matters.
    const recordSide = (
      side: IHermitePatchSide,
      count: number,
      crease: boolean,
      alongU: boolean,
      pointAt: (k: number) => AutoMovieVector3Tuple,
      transverseAt: (k: number, axis: number) => number,
    ): void => {
      for (let k: number = 0; k < count; ++k) {
        const from: AutoMovieVector3Tuple = pointAt(k === 0 ? 0 : k - 1);
        const to: AutoMovieVector3Tuple = pointAt(k === count - 1 ? k : k + 1);
        const ax: number = to[0] - from[0];
        const ay: number = to[1] - from[1];
        const az: number = to[2] - from[2];
        const tx: number = transverseAt(k, 0);
        const ty: number = transverseAt(k, 1);
        const tz: number = transverseAt(k, 2);
        const sample: number =
          curveOffsets[side.curve]! + sideIndex(count, side.reverse, k);
        if (alongU)
          recordSeamNormal(sample, crease, ax, ay, az, tx, ty, tz, flipped);
        else recordSeamNormal(sample, crease, tx, ty, tz, ax, ay, az, flipped);
      }
    };
    recordSide(sSide, cols, southCrease, true, sPt, sTanComp);
    recordSide(nSide, cols, northCrease, true, nPt, nTanComp);
    recordSide(wSide, rows, westCrease, false, wPt, wTanComp);
    recordSide(eSide, rows, eastCrease, false, ePt, eTanComp);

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
  // Cross products of edges must neither overflow nor vanish.
  const unit: number = separationScale(extent);

  for (let t: number = 0; t < totalTris; ++t) {
    const ia: number = outIndices[3 * t]!;
    const ib: number = outIndices[3 * t + 1]!;
    const ic: number = outIndices[3 * t + 2]!;
    const ax: number = outPositions[3 * ia]!;
    const ay: number = outPositions[3 * ia + 1]!;
    const az: number = outPositions[3 * ia + 2]!;
    const e1x: number = (outPositions[3 * ib]! - ax) * unit;
    const e1y: number = (outPositions[3 * ib + 1]! - ay) * unit;
    const e1z: number = (outPositions[3 * ib + 2]! - az) * unit;
    const e2x: number = (outPositions[3 * ic]! - ax) * unit;
    const e2y: number = (outPositions[3 * ic + 1]! - ay) * unit;
    const e2z: number = (outPositions[3 * ic + 2]! - az) * unit;
    const e1Len: number = hypotBinary64(e1x, e1y, e1z);
    const e2Len: number = hypotBinary64(e2x, e2y, e2z);
    if (e1Len === 0 || e2Len === 0) {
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
    triNormals.byteLength +
    physNormals.byteLength;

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
