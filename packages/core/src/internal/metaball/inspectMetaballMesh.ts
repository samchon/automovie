import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { measureMeshPieces } from "../mesh-inspection/measureMeshPieces";

/** Reuse the standard nanometre weld, component fans and strict crossing test. */
export function inspectMetaballMesh(mesh: IAutoMovieMesh): string | null {
  const topology: IAutoMovieMeshTopology = inspectMeshTopology(mesh);
  if (topology.degenerate || !topology.watertight)
    return "Welding collapses a face or breaks two-face edge incidence.";
  if (!(topology.volume > 0 && topology.volume <= Number.MAX_VALUE))
    return "The enclosed volume is not positive and representable.";
  for (const piece of measureMeshPieces(mesh))
    if (!piece.manifold || !piece.consistentlyWound)
      return "A connected piece has a split vertex fan or inconsistent winding.";
  if (prepareMeshSelfContact(mesh)(mesh.positions).crossings.length)
    return "The extracted surface crosses itself.";
  return null;
}
