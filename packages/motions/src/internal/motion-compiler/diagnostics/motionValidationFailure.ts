import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionAbortProps } from "./IMotionAbortProps";
import { toMotionError } from "./toMotionError";

/** Return independently measured findings at a shared film observation. */
export function motionValidationFailure(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset"> &
    Partial<Pick<IAutoMovieMotionHumanActionContext, "subject">>,
  findings: readonly IMotionAbortProps[],
  time: number = 0,
  point?: IAutoMovieVector3,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return {
    success: false,
    value: null,
    errors: findings.map(
      (finding: IMotionAbortProps): IAutoMovieMotionError =>
        toMotionError(
          {
            ...finding,
            performer: finding.performer || context.subject || "",
          },
          context.offset + time,
          point,
        ),
    ),
  };
}
