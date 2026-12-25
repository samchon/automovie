import type { IAutoMovieHeightRule } from "@automovie/interface";

import * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import type { IGroundDrawing } from "./IGroundDrawing";
import { divideGround } from "./divideGround";

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
const prepareGradedGround = AutoMovieGeometryGradedGroundOperations.prepareGradedGround;

/**
 * Prepare a graded rule for drawing: its ground and the triangles it is drawn
 * in. The caller that draws several areas of one rule prepares it once and
 * passes the drawing to each.
 */
export function prepareGroundTriangles(
  rule: IAutoMovieHeightRule.IGraded,
): IGroundDrawing {
  const ground: IGradedGround = prepareGradedGround(rule);
  return { ground, triangles: divideGround(ground) };
}
