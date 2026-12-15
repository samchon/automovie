import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Emit target rows of one body, side, surface and shape, each carrying the
 * surface's hand-local offset read once for all of them.
 */
export function prepareHumanArmTargetTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
  point?: IAutoMovieVector3,
): (
  placement: Omit<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "surface" | "shape"
  >,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const offset: IAutoMovieVector3 = Object.freeze({
    ...(point ?? humanHandPrepareOffset(body, side, surface, shape)().point),
  });
  return (
    placement: Omit<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "surface" | "shape"
    >,
  ): IAutoMovieMotionHumanArmTarget.ITarget => ({
    surface,
    shape,
    ...placement,
    offset,
  });
}
