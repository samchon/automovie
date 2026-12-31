import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { signedMeshVolume } from "./signedMeshVolume";

export function inspectMeshTopology(
  mesh: IAutoMovieMesh,
  welded?: IWeldMeshCornersResult,
): IAutoMovieMeshTopology {
  const p: ArrayLike<number> = mesh.positions;
  let largest: number = 0;
  for (let i: number = 0; i < p.length; ++i) {
    const absCoord: number = Math.abs(p[i]!);
    if (absCoord > largest) largest = absCoord;
  }
  const {
    indices,
    corners,
    degenerate: degenerateTriangles,
    identities,
  }: IWeldMeshCornersResult = welded ?? weldMeshCorners(mesh, "mesh topology");

  const firstEdge: Int32Array = new Int32Array(identities).fill(-1);
  let edgeCap: number = Math.max(16, Math.min(indices.length, identities * 3));
  let nextEdge: Int32Array = new Int32Array(edgeCap);
  let edgeOther: Int32Array = new Int32Array(edgeCap);
  let edgeUse: Int32Array = new Int32Array(edgeCap);
  let edgeCount: number = 0;

  function addUndirectedEdge(from: number, to: number): void {
    const low: number = from < to ? from : to;
    const high: number = from < to ? to : from;
    for (let e: number = firstEdge[low]!; e !== -1; e = nextEdge[e]!) {
      if (edgeOther[e] === high) {
        edgeUse[e] = edgeUse[e]! + 1;
        return;
      }
    }
    if (edgeCount === edgeCap) {
      edgeCap *= 2;
      const nextN: Int32Array = new Int32Array(edgeCap);
      const nextO: Int32Array = new Int32Array(edgeCap);
      const nextU: Int32Array = new Int32Array(edgeCap);
      nextN.set(nextEdge);
      nextO.set(edgeOther);
      nextU.set(edgeUse);
      nextEdge = nextN;
      edgeOther = nextO;
      edgeUse = nextU;
    }
    const e: number = edgeCount++;
    nextEdge[e] = firstEdge[low]!;
    firstEdge[low] = e;
    edgeOther[e] = high;
    edgeUse[e] = 1;
  }

  for (let index: number = 0; index < indices.length; index += 3) {
    const c0: number = corners[index]!;
    if (c0 < 0) continue;
    const c1: number = corners[index + 1]!;
    const c2: number = corners[index + 2]!;
    addUndirectedEdge(c0, c1);
    addUndirectedEdge(c1, c2);
    addUndirectedEdge(c2, c0);
  }
  let boundaryEdges: number = 0;
  let nonManifoldEdges: number = 0;
  for (let e: number = 0; e < edgeCount; ++e) {
    const count: number = edgeUse[e]!;
    if (count === 1) boundaryEdges += 1;
    else if (count > 2) nonManifoldEdges += 1;
  }
  const volume: number = signedMeshVolume(p, indices, largest);
  // Detects overflow of this code's own exact rounding, not an invalid input.
  if (overflowsBinary64(volume))
    throw new Error("mesh topology signed volume overflows");
  return {
    triangles: indices.length / 3,
    degenerate: degenerateTriangles.length,
    degenerateTriangles,
    boundaryEdges,
    nonManifoldEdges,
    watertight: edgeCount > 0 && boundaryEdges === 0 && nonManifoldEdges === 0,
    volume,
  };
}
