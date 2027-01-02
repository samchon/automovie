import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";

import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import type { IInspectMeshTopologyOutcome } from "./IInspectMeshTopologyOutcome";
import { inspectMeshTopologyOutcome } from "./inspectMeshTopologyOutcome";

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
