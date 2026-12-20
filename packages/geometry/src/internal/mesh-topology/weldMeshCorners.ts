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
  const cells: Map<string, number> = new Map();
  function key(at: number): string {
    if (policy === "exact-position") {
      const i: number = at * 3;
      return `${mesh.positions[i]},${mesh.positions[i + 1]},${mesh.positions[i + 2]}`;
    }
    return [0, 1, 2]
      .map((axis: number): number =>
        Math.round(
          mesh.positions[at * 3 + axis]! * AutoMovieGeometryMeshWeldGrid,
        ),
      )
      .join(",");
  }
  const corners: number[] = [];
  const degenerate: number[] = [];
  for (let at: number = 0; at < indices.length; at += 3) {
    const keys: string[] = [0, 1, 2].map((corner: number): string =>
      key(indices[at + corner]!),
    );
    if (new Set(keys).size < 3) {
      degenerate.push(at / 3);
      corners.push(-1, -1, -1);
      continue;
    }
    for (let corner: number = 0; corner < 3; ++corner) {
      if (physical !== undefined) {
        corners.push(physical.vertices[indices[at + corner]!]!);
        continue;
      }
      let cell: number | undefined = cells.get(keys[corner]!);
      if (cell === undefined) {
        cell = cells.size;
        cells.set(keys[corner]!, cell);
      }
      corners.push(cell);
    }
  }
  return {
    indices,
    corners,
    degenerate,
    identities: physical === undefined ? cells.size : physical.labels.length,
  };
}
