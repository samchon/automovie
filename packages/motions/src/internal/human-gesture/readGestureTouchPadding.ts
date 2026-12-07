import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanTouchEffectorPad } from "../touch-placement/prepareHumanTouchEffectorPad";

/**
 * Distance from the material fingertip landmark to its own collision surface.
 *
 * @param body The body whose profile defines the fingertip.
 * @param side The touching hand.
 * @returns The landmark-to-skin padding, metres.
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
