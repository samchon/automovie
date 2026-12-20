import type { AutoMovieGeometryGradedGroundOperations } from "../../operations/AutoMovieGeometryGradedGroundOperations";
import type { IGroundTriangles } from "./IGroundTriangles";

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;

/** A graded ground with the triangles that it is drawn in. */
export interface IGroundDrawing {
  readonly ground: IGradedGround;
  readonly triangles: IGroundTriangles;
}
