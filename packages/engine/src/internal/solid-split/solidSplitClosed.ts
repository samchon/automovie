import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";

/** Refuse a rounded result that does not form a nonempty oriented solid. */
export function solidSplitClosed(mesh: IAutoMovieMesh): IAutoMovieMesh | null {
  if (mesh.indices!.length === 0) return null;
  const topology: IAutoMovieMeshTopology =
    inspectMeshTopology(mesh);
  if (
    !topology.watertight ||
    topology.degenerate !== 0 ||
    topology.volume <= 0
  )
    throw new Error("A solid split half does not form a closed positive volume.");
  return mesh;
}
