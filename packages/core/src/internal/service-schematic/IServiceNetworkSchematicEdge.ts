import type {
  IServiceNetworkSchematicEdgePoint,
} from "./IServiceNetworkSchematicEdgePoint";

export interface IServiceNetworkSchematicEdge {
  id: string;
  from: string;
  to: string;
  points: IServiceNetworkSchematicEdgePoint[];
  length: number;
}
