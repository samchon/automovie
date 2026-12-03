import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";

/*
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
    ...HumanHand.prepareOffset(body, side, surface, shape)().point,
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
