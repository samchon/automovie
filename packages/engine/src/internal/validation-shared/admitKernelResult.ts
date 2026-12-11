import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieEngineKernelError } from "../../motion/IAutoMovieEngineKernelError";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { describeKernelRefusal } from "./describeKernelRefusal";

/** Carry a numerical kernel's finding through the public result boundary. */
export function admitKernelResult<Cause extends string>(
  result: IAutoMovieEngineRefusal<Cause>,
): IAutoMovieResult.IFailure<null, IAutoMovieEngineKernelError<Cause>>;
export function admitKernelResult<T, Cause extends string>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal<Cause>,
): IAutoMovieEngineKernelError.IResult<T, Cause>;
export function admitKernelResult<T, Cause extends string>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal<Cause>,
): IAutoMovieEngineKernelError.IResult<T, Cause> {
  if (result.success) return result;
  return {
    success: false,
    value: null,
    errors: [describeKernelRefusal(result)],
  };
}
