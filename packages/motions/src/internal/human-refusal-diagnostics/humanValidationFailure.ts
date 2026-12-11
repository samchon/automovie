import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieValidation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { toHumanMotionError } from "./toHumanMotionError";

/** Return independently measured findings at a shared film observation. */
export function humanValidationFailure(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset"> &
    Partial<Pick<IAutoMovieMotionHumanActionContext, "subject">>,
  findings: readonly IAutoMovieMotionHumanRefusal.IProps[],
  time: number = 0,
  point?: IAutoMovieVector3,
): IAutoMovieValidation.IFailure<IAutoMovieMotionError> {
  return {
    success: false,
    errors: findings.map((finding) =>
      toHumanMotionError(
        new AutoMovieMotionHumanRefusal({
          ...finding,
          performer: finding.performer ?? context.subject ?? "",
        }),
        context.offset + time,
        point,
      ),
    ),
  };
}
