import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { exactSignedVolume } from "./exactSignedVolume";

export function inspectMeshTopology(
  mesh: IAutoMovieMesh,
  welded?: IWeldMeshCornersResult,
): IAutoMovieMeshTopology {
  const p: number[] = mesh.positions;
  let overflowingVertices: Set<number> | undefined;
  let largest: number = 0;
  for (let i: number = 0; i < p.length; ++i) {
    const coordinate: number = p[i]!;
    // Detects overflow of this code's own weld-grid scaling, not an invalid
    // input. The refusal is deferred until the index run is admitted.
    if (
      overflowsBinary64(
        coordinate * AutoMovieGeometryMeshWeldGrid,
      )
    )
      (overflowingVertices ??= new Set()).add(Math.floor(i / 3));
    largest = Math.max(largest, Math.abs(coordinate));
  }
  const {
    indices,
    corners,
    degenerate: degenerateTriangles,
    identities,
  }: IWeldMeshCornersResult = welded ?? weldMeshCorners(mesh, "mesh topology");
  if (
    overflowingVertices !== undefined &&
    indices.some((index: number): boolean => overflowingVertices!.has(index))
  )
    throw new Error("mesh topology uses an unrepresentable weld cell");
  const edgeKey: (from: number, to: number) => number | string =
    createMeshEdgeKey(identities);
  const edges: Map<number | string, number> = new Map();
  for (let index: number = 0; index < indices.length; index += 3) {
    if (corners[index]! < 0) continue;
    for (let edge: number = 0; edge < 3; ++edge) {
      const from: number = corners[index + edge]!;
      const to: number = corners[index + ((edge + 1) % 3)]!;
      const name: number | string = edgeKey(
        Math.min(from, to),
        Math.max(from, to),
      );
      edges.set(name, (edges.get(name) ?? 0) + 1);
    }
  }
  let boundaryEdges: number = 0;
  let nonManifoldEdges: number = 0;
  for (const count of edges.values())
    if (count === 1) boundaryEdges += 1;
    else if (count > 2) nonManifoldEdges += 1;
  // Every intermediate of the direct sum is bounded by 6 M^3 per triangle,
  // with M the largest coordinate magnitude. When twice that total overflows,
  // this code's own sum could overflow, so the exact recomputation runs.
  const direct: boolean =
    12 * largest * largest * largest * (indices.length / 3) !== Infinity;
  let sixVolume: number = 0;
  if (direct)
    for (let index: number = 0; index < indices.length; index += 3) {
      const a: number = indices[index]! * 3;
      const b: number = indices[index + 1]! * 3;
      const c: number = indices[index + 2]! * 3;
      sixVolume +=
        p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) +
        p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) +
        p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
    }
  const volume: number = direct ? sixVolume / 6 : exactSignedVolume(p, indices);
  // Detects overflow of this code's own exact rounding, not an invalid input.
  if (overflowsBinary64(volume))
    throw new Error("mesh topology signed volume overflows");
  return {
    triangles: indices.length / 3,
    degenerate: degenerateTriangles.length,
    degenerateTriangles,
    boundaryEdges,
    nonManifoldEdges,
    watertight: edges.size > 0 && boundaryEdges === 0 && nonManifoldEdges === 0,
    volume,
  };
}
