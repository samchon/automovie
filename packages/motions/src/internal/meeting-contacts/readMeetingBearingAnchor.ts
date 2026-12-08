import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

import { meetingBearingRefusal } from "./meetingBearingRefusal";

export function readMeetingBearingAnchor(
  context: IAutoMovieMotionHumanActionContext,
  anchor: string | undefined,
): IAutoMovieMotionHumanPlacedAction {
  if (anchor === undefined)
    throw meetingBearingRefusal("participant", "anchor", anchor, "a segment hold needs the partner's earlier placed action");
  try {
    return context.action(anchor);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    throw meetingBearingRefusal("participant", "anchor", anchor, error.message);
  }
}
