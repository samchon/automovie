import type { IHumanTouchClockContact } from "../touch-contact/IHumanTouchClockContact";
import { prepareHumanTouchClockPhrase } from "../touch-contact/prepareHumanTouchClockPhrase";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingTiming,
} from "@automovie/interface";
import { motionMeetingLocal } from "../../compose/internal/motionMeetingLocal";

/**
 * The fixed phrase both roles of a hand kiss share, with the same contact
 * and departure instants read from their meeting.
 */
export function kissClock(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionMeeting,
): IHumanTouchClockContact {
  const local: IAutoMovieMotionMeetingTiming = motionMeetingLocal(
    meeting,
    context.offset,
  );
  return prepareHumanTouchClockPhrase(context, {
    reach: local.ready,
    hold: local.relax - local.ready,
    fixed: true,
    contactEvents: true,
  });
}
