import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionAbortProps } from "./IMotionAbortProps";
import { toMotionError } from "./toMotionError";

/** Return a declined motion stage with its authored or measured finding. */
export function refuseMotion(
  props: IMotionAbortProps,
  filmTime?: number,
  point?: IAutoMovieVector3,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return {
    success: false,
    value: null,
    errors: [toMotionError(props, filmTime, point)],
  };
}
