import type {
  IAutoMovieMotionError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { describeMotionFeasible } from "./describeMotionFeasible";
import type { IMotionFinding } from "./IMotionFinding";

/** Convert a motion refusal into the shared error record for callers. */
export function toMotionError(
  refusal: IMotionFinding,
  filmTime?: number,
  point?: IAutoMovieVector3,
  severity: IAutoMovieMotionError["severity"] = "error",
): IAutoMovieMotionError {
  const {
    axis, act = "", feasible = null, fix, group, instance = 0,
    kind, nearest, performer = "", quadratic, reason, source, value,
  }: IMotionFinding = refusal;
  return {
    domain: "motion",
    kind,
    severity,
    path: axis,
    value,
    expected: feasible === null ? fix : describeMotionFeasible(feasible),
    reason,
    fix,
    performer,
    act,
    instance,
    axis,
    feasible,
    ...(group === undefined ? {} : { group }),
    ...(source === undefined ? {} : { source }),
    ...(quadratic === undefined ? {} : { quadratic }),
    ...(nearest === undefined ? {} : { nearest }),
    location: {
      ...(performer === "" ? {} : { subject: performer }),
      ...(act === "" ? {} : { act }),
      ...(instance === 0 ? {} : { instance }),
      ...(filmTime === undefined ? {} : { filmTime }),
      ...(point === undefined ? {} : { point }),
    },
  };
}
