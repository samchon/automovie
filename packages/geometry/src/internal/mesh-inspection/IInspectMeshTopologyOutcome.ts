import type { IAutoMovieMeshTopology } from "@automovie/interface";

export interface IInspectMeshTopologyOutcome {
  readonly topology: IAutoMovieMeshTopology;
  readonly volumeOverflow: boolean;
}
