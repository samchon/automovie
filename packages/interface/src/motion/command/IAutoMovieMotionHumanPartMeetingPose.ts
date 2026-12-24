import type { IAutoMovieCompilerUse } from "../../compiler";
import type { IAutoMovieHumanInput } from "../../human";
import type { IAutoMoviePose } from "../../pose";
import type { IAutoMovieMotionHumanMeeting } from "../human/templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * Fit a shared pose while preserving contact between performers.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartMeetingPose<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "meetingPose";

  /** The performers, the key pose, its contacts and the window. */
  readonly props: IAutoMovieMotionHumanPartMeetingPose.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartMeetingPose {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanMeeting.IMesh<Instant>, "pose"> {
    /** Resolve the reference skeleton and pose in the shared meeting frame. */
    readonly pose: Readonly<Record<string, IAutoMovieMotionHumanPartMeetingPose.IParticipant>>;
  }

  export interface IParticipant {
    readonly body: IAutoMovieCompilerUse<IAutoMovieHumanInput>;
    readonly pose: IAutoMoviePose;
  }
}
