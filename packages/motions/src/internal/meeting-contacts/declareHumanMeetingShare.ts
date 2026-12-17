import type {
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import { HUMAN_MEETING_KINDS } from "./HUMAN_MEETING_KINDS";

/** Name every role's place in a contact, with the kind's width and dwell. */
export function declareHumanMeetingShare(
  meeting: IAutoMovieMotionHumanMeeting.IShare,
): IAutoMovieMotionHumanMeeting.IShared {
  const kind: IAutoMovieMotionHumanMeeting.IKind =
    HUMAN_MEETING_KINDS[meeting.kind];
  return {
    frames: Object.fromEntries(meeting.roles.map((
      { name }: IAutoMovieMotionHumanMeeting.IShareRole,
    ): [string, IAutoMovieMotionFrameTargetMeeting] => [
      name,
      { type: "meeting", meeting, role: name },
    ])),
    width: kind.timing.width,
    dwell: { type: "range", range: kind.timing.dwell.seconds },
    ...(kind.amplitude === undefined ? {} : { amplitude: kind.amplitude }),
  };
}
