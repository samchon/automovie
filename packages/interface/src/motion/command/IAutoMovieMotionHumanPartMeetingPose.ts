import type { IAutoMovieCompilerUse } from "../../compiler";
import type { IAutoMovieHumanInput } from "../../human";
import type { IAutoMoviePose } from "../../pose";
import type { IAutoMovieMotionHumanMeeting } from "../human/templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * Hold a key pose of two or more performers, fitted to their own bodies with its
 * contacts kept.
 */
export interface IAutoMovieMotionHumanPartMeetingPose<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "meetingPose";

  /** The performers, the key pose, its contacts and the window. */
  readonly props: Omit<IAutoMovieMotionHumanMeeting.IMesh<Instant>, "pose"> & {
    /** Resolve the reference skeleton and pose in the shared meeting frame. */
    readonly pose: Readonly<Record<string, {
      readonly body: IAutoMovieCompilerUse<IAutoMovieHumanInput>;
      readonly pose: IAutoMoviePose;
    }>>;
  };
}
