import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";

/**
 * Bind a hand surface to a displayed performer.
 *
 * The performer and required bone slots are bound once. Read the frame in
 * world space at the requested performance second.
 */
function prepareAt(
  performance: Pick<IAutoMovieMotionHumanPerformance.IView, "preparePerformer">,
  subject: string,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (t: number) => IAutoMovieMotionHumanHand.IFrame {
  const performer: IAutoMovieMotionHumanPerformance.IDisplayedPerformer =
    performance.preparePerformer(subject);
  const frame: ReturnType<typeof HumanHand.prepareFrameRead> =
    HumanHand.prepareFrameRead(performer.body, side, surface, shape);
  const bones: (t: number) => IAutoMovieResolvedBones =
    performer.prepareBones(frame.requiredBones());
  return (t: number): IAutoMovieMotionHumanHand.IFrame => frame.read(
    bones(t),
  );
}

export { prepareAt as prepareHumanHandFrameAt };
