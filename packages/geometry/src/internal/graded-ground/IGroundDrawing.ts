import type * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import type { IGroundTriangles } from "./IGroundTriangles";

/** A graded ground with the triangles that it is drawn in. */
export interface IGroundDrawing {
  readonly ground: IGradedGround;
  readonly triangles: IGroundTriangles;
}

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
