import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Carry the original findings when the next stage has no value to prepare. */
export function noMotionValue(
  result: IAutoMovieResult<unknown, IAutoMovieMotionError>,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  if (result.success)
    throw new Error("An admitted motion stage must provide its value.");
  return { ...result, value: null };
}
