import type {
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingTiming,
} from "@automovie/interface";

/*
 * A meeting's shared instants on one action's own time.
 * Parameter meeting: The meeting.
 * Parameter start: The film second of the action's time zero.
 * Returns: The instants, seconds since the action's start.
 */
export function motionMeetingLocal(
  meeting: IAutoMovieMotionMeeting,
  start: number,
): IAutoMovieMotionMeetingTiming {
  return {
    ready: meeting.instants.ready - start,
    stroke: meeting.instants.stroke - start,
    relax: meeting.instants.relax - start,
  };
}
