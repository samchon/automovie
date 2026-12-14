import type { IAutoMoviePhysicalPointBoundShapeReference } from "@automovie/interface";

/** A collider-surface reference with its explicit mode. */
export interface ITaggedPhysicalShapePointReference
  extends IAutoMoviePhysicalPointBoundShapeReference {
  type: "shape";
}
