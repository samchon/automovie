import type { IAutoMovieMesh } from "@automovie/interface";

import type { IWeldMeshCornersResult } from "./IWeldMeshCornersResult";
import { meshWeldDistance } from "./meshWeldDistance";
import { resolveMeshPhysicalVertices } from "./physicalMeshPartition/resolveMeshPhysicalVertices";
import { triangleIndicesOf } from "./triangleIndicesOf";
import { weldPoints } from "./weldPoints";

/**
 * Weld a mesh's triangle corners into the identities its topology is measured
 * over, the one weld `inspectMeshTopology` and
 * `measureMeshPieces` share.
 *
 * Without physical source correspondence, a corner is identified by its
 * position within `meshWeldDistance`, so face-local corners at
 * one point join. A mesh that declares physical sources is identified by those
 * sources instead, so two sources stay distinct where they touch. Either way, a
 * triangle whose corners stand at fewer than three points is
 * degenerate: its ordinal is listed and its corners carry no identity. The mesh
 * is only read.
 *
 * Exact-position mode measures geometry after a consumer discards physical
 * correspondence. Only equal coordinates identify a corner in this mode.
 * Authored correspondence and the weld distance remain the default.
 */
export function weldMeshCorners(
  mesh: IAutoMovieMesh,
  label: string,
  policy?: "exact-position",
): IWeldMeshCornersResult {
  const indices: number[] | Uint16Array | Uint32Array = triangleIndicesOf(
    mesh,
    label,
  );
  const exact: boolean = policy === "exact-position";
  const physical =
    exact || mesh.physicalVertices === undefined
      ? undefined
      : resolveMeshPhysicalVertices(mesh);
  const points: Int32Array = weldPoints(
    mesh.positions,
    exact ? 0 : meshWeldDistance(mesh.positions),
  );
  // Points are numbered again in the order valid corners reach them.
  const ordinals: Int32Array = new Int32Array(points.length).fill(-1);
  const corners: number[] = new Array<number>(indices.length);
  const degenerate: number[] = [];
  let reached: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = points[indices[at]!]!;
    const b: number = points[indices[at + 1]!]!;
    const c: number = points[indices[at + 2]!]!;
    const collapsed: boolean = a === b || b === c || c === a;
    if (collapsed) degenerate.push(at / 3);
    for (let i: number = at; i < at + 3; ++i) {
      const vertex: number = indices[i]!;
      if (collapsed) corners[i] = -1;
      else if (physical !== undefined) corners[i] = physical.vertices[vertex]!;
      else {
        const point: number = points[vertex]!;
        if (ordinals[point] === -1) ordinals[point] = reached++;
        corners[i] = ordinals[point]!;
      }
    }
  }
  return {
    indices,
    corners,
    degenerate,
    identities: physical === undefined ? reached : physical.labels.length,
  };
}
