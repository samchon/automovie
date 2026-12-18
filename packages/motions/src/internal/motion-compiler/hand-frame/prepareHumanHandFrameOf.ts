import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

/**
 * Bind a hand surface to resolved world bones.
 *
 * Each read samples the canonical bone slots required by the surface.
 */
function prepareOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
    | undefined
  )[],
) => IAutoMovieMotionHumanHand.IFrame {
  return humanHandPrepareFrame(body, side, surface, shape);
}

export { prepareOf as prepareHumanHandFrameOf };
