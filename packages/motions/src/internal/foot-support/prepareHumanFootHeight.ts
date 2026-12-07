import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPlacedHeight } from "./prepareHumanFootPlacedHeight";
import type { PrepareHumanFootHeightPoint } from "./PrepareHumanFootHeightPoint";

/**
 * Prepare only the world height of one fixed articulated sole socket.
 * Parameter body: The unchanged canonical body owning its socket and rest joints.
 * Parameter side: The foot.
 * Parameter point: The same sole socket or toes joint accepted by HumanFoot.point.
 * Parameter toes: Fixed toe flexion, degrees; zero when absent.
 * Returns: The exact metre Y component of HumanFoot.point for each actual
 * placement.
 */
export function prepareHumanFootHeight(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootHeightPoint,
  toes: number = 0,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  return prepareHumanFootPlacedHeight(
    prepareHumanFootOffset(body, side, point)(toes),
  );
}
