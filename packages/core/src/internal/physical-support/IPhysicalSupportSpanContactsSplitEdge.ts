import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";

export interface IPhysicalSupportSpanContactsSplitEdge {
  a: AutoMovieCorePhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  length: number;
  face: readonly number[];
  split(pivot: IPhysicalSupportSpanContactsSplitPivot): number[];
}
