import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";

export interface IPhysicalSupportSpanContactsSplitEdge {
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  length: number;
  face: readonly number[];
  split(pivot: IPhysicalSupportSpanContactsSplitPivot): number[];
}
