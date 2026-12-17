import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";

/** Settle into one posture that meets every support, measured angle and centre of mass. */
export interface IAutoMovieMotionHumanPartHoldPosture<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "holdPosture";

  /** The relations the posture meets and the interval it is held over. */
  readonly props: IAutoMovieMotionHumanPose.IFit & {
    /** The instant the body leaves its entered posture. */
    readonly start: Instant;

    /** The instant every relation is met. */
    readonly time: Instant;

    /** The last instant the posture is held. */
    readonly end: Instant;
  };
}
