import type {
  IAutoMovieMesh,
  IAutoMovieResolvedPhysicalVertices,
} from "@automovie/interface";

import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";
import type { IWeldMeshCornersResult } from "./IWeldMeshCornersResult";
import { resolveMeshPhysicalVertices } from "./physicalMeshPartition/resolveMeshPhysicalVertices";
import { triangleIndicesOf } from "./triangleIndicesOf";

/**
 * Weld a mesh's triangle corners into the identities its topology is measured
 * over, the one weld `inspectMeshTopology` and
 * `measureMeshPieces` share.
 *
 * Without physical source correspondence, a corner is identified by its
 * position rounded on the `AutoMovieGeometryMeshWeldGrid` lattice, so face-local corners at
 * one point join. A mesh that declares physical sources is identified by those
 * sources instead, so two sources stay distinct where they touch. Either way, a
 * triangle whose corners round onto fewer than three lattice cells is
 * degenerate: its ordinal is listed and its corners carry no identity. The mesh
 * is only read.
 *
 * Exact-position mode measures geometry after a consumer discards physical
 * correspondence. Only equal coordinates identify a corner in this mode.
 * Authored correspondence and grid rounding remain the default.
 */
export function weldMeshCorners(
  mesh: IAutoMovieMesh,
  label: string,
  policy?: "exact-position",
): IWeldMeshCornersResult {
  const indices: number[] = triangleIndicesOf(mesh, label);
  const physical: IAutoMovieResolvedPhysicalVertices | undefined =
    policy === "exact-position" || mesh.physicalVertices === undefined
      ? undefined
      : resolveMeshPhysicalVertices(mesh);
  const positions: number[] = mesh.positions;
  const vertexCount: number = positions.length / 3;
  const exactPosition: boolean = policy === "exact-position";
  const grid: number = AutoMovieGeometryMeshWeldGrid;

  const corners: number[] = new Array<number>(indices.length);
  const degenerate: number[] = [];

  // Open-addressing (x, y, z) hash table and per-vertex cell cache (only
  // allocated when physical identities are absent). Uses a call-local
  // Float64Array/Int32Array view so every binary64 coordinate (including
  // +-Infinity) hashes cleanly with zero strings and zero module globals.
  let vertexCell: Int32Array | null = null;
  let htSize: number = 0;
  let htMask: number = 0;
  let htSlots: Int32Array | null = null;
  let cellX: Float64Array | null = null;
  let cellY: Float64Array | null = null;
  let cellZ: Float64Array | null = null;
  let cellCap: number = 0;
  let cellCount: number = 0;
  const f64View: Float64Array = new Float64Array(1);
  const i32View: Int32Array = new Int32Array(f64View.buffer);

  if (physical === undefined) {
    vertexCell = new Int32Array(vertexCount).fill(-1);
    cellCap = Math.max(16, vertexCount);
    cellX = new Float64Array(cellCap);
    cellY = new Float64Array(cellCap);
    cellZ = new Float64Array(cellCap);
    htSize = 32;
    while (htSize < cellCap * 2) htSize *= 2;
    htMask = htSize - 1;
    htSlots = new Int32Array(htSize).fill(-1);
  }

  function hashTriple(x: number, y: number, z: number): number {
    f64View[0] = x;
    let h: number = Math.imul(i32View[0]!, 0x9e3779b1) ^ i32View[1]!;
    f64View[0] = y;
    h = Math.imul(h ^ i32View[0]!, 0x85ebca6b) ^ i32View[1]!;
    f64View[0] = z;
    h = Math.imul(h ^ i32View[0]!, 0xc2b2ae35) ^ i32View[1]!;
    h ^= h >>> 16;
    return h;
  }

  function internPoint(x: number, y: number, z: number): number {
    let slots: Int32Array = htSlots!;
    let xs: Float64Array = cellX!;
    let ys: Float64Array = cellY!;
    let zs: Float64Array = cellZ!;
    if (cellCount * 2 >= htSize) {
      htSize *= 2;
      htMask = htSize - 1;
      slots = new Int32Array(htSize).fill(-1);
      for (let id: number = 0; id < cellCount; ++id) {
        let p: number = hashTriple(xs[id]!, ys[id]!, zs[id]!) & htMask;
        while (slots[p] !== -1) p = (p + 1) & htMask;
        slots[p] = id;
      }
      htSlots = slots;
    }
    let p: number = hashTriple(x, y, z) & htMask;
    while (true) {
      const existing: number = slots[p]!;
      if (existing === -1) break;
      if (xs[existing] === x && ys[existing] === y && zs[existing] === z)
        return existing;
      p = (p + 1) & htMask;
    }
    const id: number = cellCount++;
    if (id === cellCap) {
      cellCap *= 2;
      const nextX: Float64Array = new Float64Array(cellCap);
      const nextY: Float64Array = new Float64Array(cellCap);
      const nextZ: Float64Array = new Float64Array(cellCap);
      nextX.set(xs);
      nextY.set(ys);
      nextZ.set(zs);
      xs = nextX;
      ys = nextY;
      zs = nextZ;
      cellX = xs;
      cellY = ys;
      cellZ = zs;
    }
    xs[id] = x;
    ys[id] = y;
    zs[id] = z;
    slots[p] = id;
    return id;
  }

  const physVerts: number[] | undefined = physical?.vertices;
  for (let at: number = 0; at < indices.length; at += 3) {
    const v0: number = indices[at]!;
    const v1: number = indices[at + 1]!;
    const v2: number = indices[at + 2]!;
    if (v0 === v1 || v1 === v2 || v2 === v0) {
      degenerate.push(at / 3);
      corners[at] = -1;
      corners[at + 1] = -1;
      corners[at + 2] = -1;
      continue;
    }
    if (vertexCell !== null) {
      const k0: number = vertexCell[v0]!;
      const k1: number = vertexCell[v1]!;
      const k2: number = vertexCell[v2]!;
      if (k0 >= 0 && k1 >= 0 && k2 >= 0) {
        if (k0 === k1 || k1 === k2 || k2 === k0) {
          degenerate.push(at / 3);
          corners[at] = -1;
          corners[at + 1] = -1;
          corners[at + 2] = -1;
        } else {
          corners[at] = k0;
          corners[at + 1] = k1;
          corners[at + 2] = k2;
        }
        continue;
      }
    }
    const i0: number = v0 * 3;
    const i1: number = v1 * 3;
    const i2: number = v2 * 3;
    let x0: number;
    let y0: number;
    let z0: number;
    let x1: number;
    let y1: number;
    let z1: number;
    let x2: number;
    let y2: number;
    let z2: number;
    if (exactPosition) {
      x0 = positions[i0]! + 0;
      y0 = positions[i0 + 1]! + 0;
      z0 = positions[i0 + 2]! + 0;
      x1 = positions[i1]! + 0;
      y1 = positions[i1 + 1]! + 0;
      z1 = positions[i1 + 2]! + 0;
      x2 = positions[i2]! + 0;
      y2 = positions[i2 + 1]! + 0;
      z2 = positions[i2 + 2]! + 0;
    } else {
      x0 = Math.round(positions[i0]! * grid) + 0;
      y0 = Math.round(positions[i0 + 1]! * grid) + 0;
      z0 = Math.round(positions[i0 + 2]! * grid) + 0;
      x1 = Math.round(positions[i1]! * grid) + 0;
      y1 = Math.round(positions[i1 + 1]! * grid) + 0;
      z1 = Math.round(positions[i1 + 2]! * grid) + 0;
      x2 = Math.round(positions[i2]! * grid) + 0;
      y2 = Math.round(positions[i2 + 1]! * grid) + 0;
      z2 = Math.round(positions[i2 + 2]! * grid) + 0;
    }
    if (
      (x0 === x1 && y0 === y1 && z0 === z1) ||
      (x1 === x2 && y1 === y2 && z1 === z2) ||
      (x2 === x0 && y2 === y0 && z2 === z0)
    ) {
      degenerate.push(at / 3);
      corners[at] = -1;
      corners[at + 1] = -1;
      corners[at + 2] = -1;
      continue;
    }
    if (physVerts !== undefined) {
      corners[at] = physVerts[v0]!;
      corners[at + 1] = physVerts[v1]!;
      corners[at + 2] = physVerts[v2]!;
      continue;
    }
    const vc: Int32Array = vertexCell!;
    let c0: number = vc[v0]!;
    if (c0 === -1) {
      c0 = internPoint(x0, y0, z0);
      vc[v0] = c0;
    }
    let c1: number = vc[v1]!;
    if (c1 === -1) {
      c1 = internPoint(x1, y1, z1);
      vc[v1] = c1;
    }
    let c2: number = vc[v2]!;
    if (c2 === -1) {
      c2 = internPoint(x2, y2, z2);
      vc[v2] = c2;
    }
    corners[at] = c0;
    corners[at + 1] = c1;
    corners[at + 2] = c2;
  }
  return {
    indices,
    corners,
    degenerate,
    identities: physical === undefined ? cellCount : physical.labels.length,
  };
}
