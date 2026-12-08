import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/** Place a named cue at the shared meeting time. */
export function prepareHumanMeetingCue(
  _context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ICue,
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPart({
    cues: [
      {
        entity: props.entity,
        name: props.name,
        time: props.phases.time(props.at),
      },
    ],
  });
}
