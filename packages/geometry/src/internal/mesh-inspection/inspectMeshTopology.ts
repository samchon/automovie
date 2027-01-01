import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { signedMeshVolume } from "./signedMeshVolume";

export interface IInspectMeshTopologyOutcome {
  readonly topology: IAutoMovieMeshTopology;
  readonly volumeOverflow: boolean;
}

/**
 * Measure incidence and signed volume separately so a caller can report an
 * incidence fault before an unrepresentable volume.
 */
export function inspectMeshTopologyOutcome(
  mesh: IAutoMovieMesh,
  welded?: IWeldMeshCornersResult,
): IInspectMeshTopologyOutcome {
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

  let edgeCap: number = Math.max(16, Math.min(indices.length, identities * 3));
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let edgeUse: Int32Array = new Int32Array(edgeCap);
  let tableCap: number = 32;
  while (tableCap < edgeCap * 2) tableCap *= 2;
  let tableMask: number = tableCap - 1;
  let slots: Int32Array = new Int32Array(tableCap).fill(-1);
  let edgeCount: number = 0;

  function rehash(): void {
    tableCap *= 2;
    tableMask = tableCap - 1;
    slots = new Int32Array(tableCap).fill(-1);
    for (let e: number = 0; e < edgeCount; ++e) {
      let slot: number =
        (Math.imul(edgeLow[e]!, 2654435761) ^
          Math.imul(edgeHigh[e]!, 2246822519)) &
        tableMask;
      while (slots[slot] !== -1) slot = (slot + 1) & tableMask;
      slots[slot] = e;
    }
  }

  function addUndirectedEdge(from: number, to: number): void {
    const low: number = from < to ? from : to;
    const high: number = from < to ? to : from;
    let slot: number =
      (Math.imul(low, 2654435761) ^ Math.imul(high, 2246822519)) & tableMask;
    for (;;) {
      const existing: number = slots[slot]!;
      if (existing === -1) break;
      if (edgeLow[existing] === low && edgeHigh[existing] === high) {
        edgeUse[existing] = edgeUse[existing]! + 1;
        return;
      }
      slot = (slot + 1) & tableMask;
    }
    if (edgeCount === edgeCap) {
      edgeCap *= 2;
      const nextL: Int32Array = new Int32Array(edgeCap);
      const nextH: Int32Array = new Int32Array(edgeCap);
      const nextU: Int32Array = new Int32Array(edgeCap);
      nextL.set(edgeLow);
      nextH.set(edgeHigh);
      nextU.set(edgeUse);
      edgeLow = nextL;
      edgeHigh = nextH;
      edgeUse = nextU;
    }
    const e: number = edgeCount++;
    edgeLow[e] = low;
    edgeHigh[e] = high;
    edgeUse[e] = 1;
    slots[slot] = e;
    if (edgeCount * 2 >= tableCap) rehash();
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
  const volumeOverflow: boolean = overflowsBinary64(volume);
  return {
    topology: {
      triangles: indices.length / 3,
      degenerate: degenerateTriangles.length,
      degenerateTriangles,
      boundaryEdges,
      nonManifoldEdges,
      watertight: edgeCount > 0 && boundaryEdges === 0 && nonManifoldEdges === 0,
      volume,
    },
    volumeOverflow,
  };
}

export function inspectMeshTopology(
  mesh: IAutoMovieMesh,
  welded?: IWeldMeshCornersResult,
): IAutoMovieMeshTopology {
  const outcome: IInspectMeshTopologyOutcome = inspectMeshTopologyOutcome(mesh, welded);
  // Detects overflow of this code's own exact rounding, not an invalid input.
  if (outcome.volumeOverflow)
    throw new Error("mesh topology signed volume overflows");
  return outcome.topology;
}
