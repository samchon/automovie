import type { IAutoMovieError, IAutoMovieMotionProp, IAutoMovieResult } from "@automovie/interface";

import type { IPropMotionFinding } from "./IPropMotionFinding";
import { describePropMotionFinding } from "./describePropMotionFinding";

/** Report a prop refusal alongside its available placement or plan. */
export function refusePropMotion<T, Cause extends string>(
  subject: string,
  act: string,
  value: T,
  cause: Cause,
  finding: IPropMotionFinding,
  location?: IAutoMovieError.ILocation,
): IAutoMovieResult.IFailure<T, IAutoMovieMotionProp.IError<Cause>> {
  return { success: false, value, errors: [describePropMotionFinding(subject, act, cause, finding, location)] };
}
