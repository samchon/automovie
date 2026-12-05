import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody } from "@automovie/interface";
import { prepareHumanTouchEffectorPad } from "../touch-placement/prepareHumanTouchEffectorPad";

/**
 * Distance from the material fingertip landmark to its own collision surface.
 * Parameter body: The body whose profile defines the fingertip.
 * Parameter side: The touching hand.
 * Returns: The landmark-to-skin padding, metres.
 */
export function readGestureTouchPadding(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  return prepareHumanTouchEffectorPad(body, side)({
    surface: "indexTip",
    shape: "flat",
  });
}
