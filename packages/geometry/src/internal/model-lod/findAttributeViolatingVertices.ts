import type { IAutoMovieMesh } from "@automovie/interface";

import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";

const COLOR_LIMIT: number = 1e-3;
const UV_LIMIT: number = 1e-4;
const RELIEF_LIMIT: number = 1e-4;
const DEG2RAD: number = Math.PI / 180;
const RAD2DEG: number = 180 / Math.PI;
const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;

/**
 * Verify that every vertex removed during mesh reduction has its per-vertex attributes
 * (colors, normals, UVs, moreUvs, reliefWeights) reproduced by linear barycentric
 * interpolation on the nearest reduced triangle.
 *
 * Returns all removed vertex indices whose attribute deviation exceeds tolerance,
 * along with the worst observed vertex-normal deviation in degrees.
 */
export function findAttributeViolatingVertices(
  mesh: IAutoMovieMesh,
  reducedVertices: readonly number[],
  reducedIndices: readonly number[],
  geoNormalAngleDegrees: number = 0,
  localError: number = 0,
): {
  readonly violating: readonly number[];
  readonly maxVertexNormalAngleDegrees: number;
} {
  const vertexCount: number = Math.floor(mesh.positions.length / 3);
  const hasNormals: boolean = mesh.normals !== null && mesh.normals.length >= 3 * vertexCount;
  const hasUvs: boolean = mesh.uvs !== null && mesh.uvs.length >= 2 * vertexCount;
  const hasColors: boolean = mesh.colors !== undefined && mesh.colors.length >= 3 * vertexCount;
  const hasMoreUvs: boolean =
    mesh.moreUvs !== undefined && mesh.moreUvs.length > 0;
  const hasRelief: boolean =
    mesh.reliefWeights !== undefined && mesh.reliefWeights.length >= vertexCount;
  if (!hasNormals && !hasUvs && !hasColors && !hasMoreUvs && !hasRelief) {
    return { violating: [], maxVertexNormalAngleDegrees: 0 };
  }

  const kept: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < reducedVertices.length; ++i) {
    kept[reducedVertices[i]!] = 1;
  }

  if (reducedVertices.length === vertexCount)
    return { violating: [], maxVertexNormalAngleDegrees: 0 };
  const pos = mesh.positions;
  const triVerts = Int32Array.from(reducedIndices, (i: number): number => reducedVertices[i]!);
  // A single removed vertex only needs one scan. Otherwise share the
  // hierarchy and nearest-point workspace across all removed vertices.
  const nearest = prepareNearestSurfaceSearch(
    buildRayHierarchy(pos, triVerts, vertexCount - reducedVertices.length === 1),
  );

  const baseNormalDegLimit: number =
    AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
  const maxNormalDegLimit: number = Math.max(
    baseNormalDegLimit,
    geoNormalAngleDegrees + baseNormalDegLimit,
  );
  const colorStride: number = hasColors
    ? Math.round(mesh.colors!.length / vertexCount)
    : 0;
  const reliefStride: number = hasRelief
    ? Math.round(mesh.reliefWeights!.length / vertexCount)
    : 0;

  const point: number[] = [0, 0, 0];
  const violating: number[] = [];
  let maxVertexNormalAngleDegrees: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (kept[v]) continue;
    point[0] = pos[3 * v]!;
    point[1] = pos[3 * v + 1]!;
    point[2] = pos[3 * v + 2]!;
    const hit = nearest(point);
    if (hit === null || !(hit.distance <= localError)) {
      violating.push(v);
      continue;
    }
    const va: number = triVerts[3 * hit.triangle]!;
    const vb: number = triVerts[3 * hit.triangle + 1]!;
    const vc: number = triVerts[3 * hit.triangle + 2]!;
    const [w0, w1, w2] = hit.weights;
    const actualDist: number = hit.distance;
    // On flat surfaces (actualDist === 0), UV tolerance stays tight (UV_LIMIT = 1e-4).
    // On genuinely curved surfaces (actualDist > 0), allow smooth UV drift proportional
    // to actual geometric chord sag times the covering triangle's UV-per-position stretch.
    let failed: boolean = false;

    if (hasColors) {
      const colors = mesh.colors!;
      for (let k: number = 0; k < colorStride; ++k) {
        const interp: number =
          w0 * colors[colorStride * va + k]! +
          w1 * colors[colorStride * vb + k]! +
          w2 * colors[colorStride * vc + k]!;
        if (Math.abs(colors[colorStride * v + k]! - interp) > COLOR_LIMIT) {
          failed = true;
          break;
        }
      }
    }

    if (!failed && hasNormals) {
      const normals = mesh.normals!;
      const nx: number = normals[3 * v]!;
      const ny: number = normals[3 * v + 1]!;
      const nz: number = normals[3 * v + 2]!;
      const ix: number =
        w0 * normals[3 * va]! + w1 * normals[3 * vb]! + w2 * normals[3 * vc]!;
      const iy: number =
        w0 * normals[3 * va + 1]! + w1 * normals[3 * vb + 1]! + w2 * normals[3 * vc + 1]!;
      const iz: number =
        w0 * normals[3 * va + 2]! + w1 * normals[3 * vb + 2]! + w2 * normals[3 * vc + 2]!;
      const nLen: number = hypotBinary64(nx, ny, nz);
      const iLen: number = hypotBinary64(ix, iy, iz);
      if (!(nLen > 0 && nLen < Infinity && iLen > 0 && iLen < Infinity)) {
        failed = true;
      } else {
        const ax: number = nx / nLen, ay: number = ny / nLen, az: number = nz / nLen;
        const bx: number = ix / iLen, by: number = iy / iLen, bz: number = iz / iLen;
        const dot: number = ax * bx + ay * by + az * bz;
        const cross: number = hypotBinary64(
          ay * bz - az * by,
          az * bx - ax * bz,
          ax * by - ay * bx,
        );
        const deg: number =
          ax === bx && ay === by && az === bz
            ? 0
            : atan2Binary64(cross, dot) * RAD2DEG * OUTWARD_SCALE;
        if (deg > maxVertexNormalAngleDegrees) maxVertexNormalAngleDegrees = deg;
        if (!(deg <= maxNormalDegLimit)) failed = true;
      }
    }

    if (!failed && hasUvs) {
      const uvs = mesh.uvs!;
      const uvTol: number = uvToleranceForTri(
        pos,
        uvs,
        va,
        vb,
        vc,
        actualDist,
        geoNormalAngleDegrees,
        localError,
      );
      for (let k: number = 0; k < 2; ++k) {
        const interp: number =
          w0 * uvs[2 * va + k]! + w1 * uvs[2 * vb + k]! + w2 * uvs[2 * vc + k]!;
        if (!(uvTol < Infinity && Math.abs(uvs[2 * v + k]! - interp) <= uvTol)) {
          failed = true;
          break;
        }
      }
    }

    if (!failed && hasMoreUvs) {
      for (const layer of mesh.moreUvs!) {
        if (layer.length < 2 * vertexCount) continue;
        const uvTol: number = uvToleranceForTri(
          pos,
          layer,
          va,
          vb,
          vc,
          actualDist,
          geoNormalAngleDegrees,
          localError,
        );
        for (let k: number = 0; k < 2; ++k) {
          const interp: number =
            w0 * layer[2 * va + k]! + w1 * layer[2 * vb + k]! + w2 * layer[2 * vc + k]!;
          if (!(uvTol < Infinity && Math.abs(layer[2 * v + k]! - interp) <= uvTol)) {
            failed = true;
            break;
          }
        }
        if (failed) break;
      }
    }

    if (!failed && hasRelief) {
      const rw = mesh.reliefWeights!;
      for (let k: number = 0; k < reliefStride; ++k) {
        const interp: number =
          w0 * rw[reliefStride * va + k]! +
          w1 * rw[reliefStride * vb + k]! +
          w2 * rw[reliefStride * vc + k]!;
        if (Math.abs(rw[reliefStride * v + k]! - interp) > RELIEF_LIMIT) {
          failed = true;
          break;
        }
      }
    }

    if (failed) violating.push(v);
  }

  return { violating, maxVertexNormalAngleDegrees };
}

function uvToleranceForTri(
  pos: ArrayLike<number>,
  uvs: ArrayLike<number>,
  va: number,
  vb: number,
  vc: number,
  actualDist: number,
  geoNormalAngleDegrees: number,
  localError: number,
): number {
  if (actualDist <= 1e-12 && geoNormalAngleDegrees <= 1e-9) return UV_LIMIT;
  let maxStretch: number = 0;
  let maxEdge: number = 0;
  const pairs: readonly (readonly [number, number])[] = [
    [va, vb],
    [vb, vc],
    [vc, va],
  ];
  for (let i: number = 0; i < 3; ++i) {
    const [p, q] = pairs[i]!;
    const dp: number = hypotBinary64(
      pos[3 * q]! - pos[3 * p]!,
      pos[3 * q + 1]! - pos[3 * p + 1]!,
      pos[3 * q + 2]! - pos[3 * p + 2]!,
    );
    if (dp > maxEdge) maxEdge = dp;
    if (dp <= 1e-12) continue;
    const duv: number = hypotBinary64(
      uvs[2 * q]! - uvs[2 * p]!,
      uvs[2 * q + 1]! - uvs[2 * p + 1]!,
    );
    const stretch: number = duv / dp;
    if (stretch > maxStretch) maxStretch = stretch;
  }
  const cosBend: number = cosBinary64(Math.min(90, geoNormalAngleDegrees) * DEG2RAD);
  const effectiveMove: number =
    actualDist + localError + maxEdge * (1 - cosBend);
  return Math.max(UV_LIMIT, maxStretch * effectiveMove);
}
