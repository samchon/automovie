import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { describeHumanRefusalFeasible } from "./describeHumanRefusalFeasible";

/** Convert a refusal into an actionable finding for callers and visual review. */
export function toHumanMotionError(
  refusal: IAutoMovieMotionHumanRefusal,
  filmTime?: number,
  point?: IAutoMovieVector3,
  severity: IAutoMovieMotionError["severity"] = "error",
): IAutoMovieMotionError {
  const {
    axis, act, feasible, fix, group, instance, kind, performer, reason, value,
  }: IAutoMovieMotionHumanRefusal = refusal;
  return {
    domain: "motion",
    kind,
    severity,
    path: axis,
    value,
    expected: feasible === null ? fix : describeHumanRefusalFeasible(feasible),
    reason,
    fix,
    performer,
    act,
    instance,
    axis,
    feasible,
    ...(group === undefined ? {} : { group }),
    location: {
      ...(performer === "" ? {} : { subject: performer }),
      ...(act === "" ? {} : { act }),
      ...(instance === 0 ? {} : { instance }),
      ...(filmTime === undefined ? {} : { filmTime }),
      ...(point === undefined ? {} : { point }),
    },
  };
}
