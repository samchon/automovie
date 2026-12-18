import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanRepeatedArm } from "../../repeat-placement/prepareHumanRepeatedArm";
import { prepareHumanRepeatedJoints } from "../../repeat-placement/prepareHumanRepeatedJoints";

/** Dispatch an authored repeat window after resolving its phase bounds. */
export function prepareRepeatedStroke<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const begins: number = props.phases.time(props.start);
  const ends: number = props.phases.time(props.end);
  if (ends <= begins)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "end",
      value: props.end,
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    }, context.offset + begins);
  if (props.stroke.type === "joint")
    return prepareHumanRepeatedJoints(context, props, begins, ends);
  return prepareHumanRepeatedArm(context, props, begins, ends);
}
