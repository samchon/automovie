import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { findMeetingPlace } from "../coupled/findMeetingPlace";
import { prepareTraceStart } from "../path/prepareTraceStart";

/** Read the starting frame of the repeated stroke. */
export function readRepeatStart(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IStart,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = props.stroke;
  switch (stroke.type) {
    case "between":
      return { success: true, value: stroke.from.target };
    case "slide":
    case "pivot":
      return { success: true, value: stroke.goal };
    case "trace":
      return prepareTraceStart(context, { path: stroke.path, frame: stroke.frame });
    case "meeting":
      return findMeetingPlace(context, stroke.meeting, "stroke.meeting");
    case "twist":
    case "aim":
    case "joint":
    case "orbit":
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "stroke",
        value: stroke.type,
        reason: `a ${stroke.type} stroke starts wherever the hand or the joint already is`,
        fix: "approach the goal the hand holds the tool at instead",
      }, context.offset);
  }
}
