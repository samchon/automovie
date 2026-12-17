import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import { findMeetingPlace } from "../motion-compiler/coupled/findMeetingPlace";
import { readMeetingFrame } from "../motion-compiler/coupled/readMeetingFrame";

/** This performer's contact frame of a shared meeting. */
export function frameOf(
  context: IAutoMovieMotionHumanActionContext,
  meeting: Pick<IAutoMovieMotionHumanMeeting.IShared, "frames">,
  time: number,
): ReturnType<typeof readMeetingFrame> {
  const place: ReturnType<typeof findMeetingPlace> = findMeetingPlace(
    context,
    meeting,
    "meeting",
    time,
  );
  return place.success
    ? readMeetingFrame(context, place.value, "meeting")
    : place;
}
