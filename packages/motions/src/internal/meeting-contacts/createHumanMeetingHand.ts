import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanMeetingKindHand,
  IAutoMovieMotionHumanTargetGrid,
} from "@automovie/interface";

/** Declare a meeting's hand surface, shape, height and facing. */
export function createHumanMeetingHand(
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
  height: IAutoMovieMotionHumanTargetGrid.Height,
  facing: IAutoMovieMotionHumanMeeting.KindFacing,
): IAutoMovieMotionHumanMeetingKindHand {
  return { type: "hand", surface, shape, height, facing };
}
