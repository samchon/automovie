import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { measureMeshPieces } from "../mesh-inspection/measureMeshPieces";
import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";

/**
 * Reuse the standard weld, component fans and strict crossing test.
 *
 * @param onSimple Called for a sound mesh whose vertices all lie apart and have
 *   one fan of faces each. After an edit, `inspectMetaballPatch` can then prove
 *   the mesh sound from the changed part.
 */
export function inspectMetaballMesh(mesh: IAutoMovieMesh, onSimple?: () => void): string | null {
  const welded: IWeldMeshCornersResult = weldMeshCorners(mesh, "mesh topology");
  let topology: IAutoMovieMeshTopology;
  try {
    topology = inspectMeshTopology(mesh, welded);
  } catch (error) {
    if (error instanceof Error && error.message === "mesh topology signed volume overflows")
      return "The enclosed volume is not positive and representable.";
    throw error;
  }
  if (topology.degenerate || !topology.watertight)
    return "Welding collapses a face or breaks two-face edge incidence.";
  // Enclosed mesh volume accumulation can overflow binary64.
  if (topology.volume <= 0 || topology.volume === Infinity)
    return "The enclosed volume is not positive and representable.";
  let fans: number = 0;
  for (const piece of measureMeshPieces(mesh, false, welded)) {
    if (!piece.manifold || !piece.consistentlyWound)
      return "A connected piece has a split vertex fan or inconsistent winding.";
    fans += piece.vertices;
  }
  const apart: { every: boolean } = { every: false };
  const read = prepareMeshSelfContact(mesh, (vertices) => {
    apart.every = vertices.every((id, vertex) => id === vertex);
  });
  // One crossing is enough to refuse the mesh.
  if (read(mesh.positions, undefined, true).crossings.length)
    return "The extracted surface crosses itself.";
  // Pieces that touch in a vertex count it once each.
  if (apart.every && fans === welded.identities) onSimple?.();
  return null;
}
