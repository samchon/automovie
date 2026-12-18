import type { IGradedGround } from "./IGradedGround";
import type { IGroundTriangles } from "./IGroundTriangles";

/** A graded ground with the triangles that it is drawn in. */
export interface IGroundDrawing {
  readonly ground: IGradedGround;
  readonly triangles: IGroundTriangles;
}
