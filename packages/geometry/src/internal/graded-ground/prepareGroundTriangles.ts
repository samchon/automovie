import { AutoMovieGeometryGradedGroundOperations } from "../../operations/AutoMovieGeometryGradedGroundOperations";
import type { IAutoMovieHeightRule } from "@automovie/interface";

import { divideGround } from "./divideGround";

import type { IGroundDrawing } from "./IGroundDrawing";

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
const prepareGradedGround = AutoMovieGeometryGradedGroundOperations.prepareGradedGround;

/**
 * Prepare a graded rule for drawing: its ground and the triangles it is drawn
 * in. The caller that draws several areas of one rule prepares it once and
 * passes the drawing to each.
 *
 * @throws {Error} If its tolerance takes too many triangles.
 */
export function prepareGroundTriangles(
  rule: IAutoMovieHeightRule.IGraded,
): IGroundDrawing {
  const ground: IGradedGround = prepareGradedGround(rule);
  return { ground, triangles: divideGround(ground) };
}
