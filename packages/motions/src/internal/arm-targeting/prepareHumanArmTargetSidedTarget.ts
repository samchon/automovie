import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Emit sided target rows of one body, side, surface and shape, each carrying
 * the surface's hand-local offset read once for all of them.
 */
export function prepareHumanArmTargetSidedTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
): (
  placement: Omit<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "surface" | "shape"
  >,
) => IAutoMovieMotionHumanArmTarget.ISided {
  const offset: IAutoMovieVector3 = Object.freeze({
    ...humanHandPrepareOffset(body, side, surface, shape)().point,
  });
  return (
    placement: Omit<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "surface" | "shape"
    >,
  ): IAutoMovieMotionHumanArmTarget.ISided => ({
    side,
    surface,
    shape,
    ...placement,
    offset,
  });
}
