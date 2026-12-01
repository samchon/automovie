import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A body settling into a posture held in a frame (`prepareHumanSettle`).
 */
export interface IHumanSettle {
  /* The posture it leaves, at a second. */
  before: (seconds: number) => IAutoMovieMotionHumanPosture;

  /* The posture it reaches, in the frame. */
  posture: IAutoMovieMotionHumanPosture;

  /* The frame, read live. */
  frame: IAutoMovieMotionFrameTarget;

  /* The points the root passes, in order. */
  via: readonly IAutoMovieMotionFrameTarget[];

  /* The action second it leaves. */
  from: number;

  /* The action second it arrives, later than `from`. */
  to: number;

  /* The share of the window's clock at a second. */
  share: (seconds: number) => number;
}
