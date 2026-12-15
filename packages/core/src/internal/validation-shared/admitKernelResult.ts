import type { IAutoMovieResult } from "@automovie/interface";

import type { IAutoMovieCoreKernelError } from "../../motion/evaluation/IAutoMovieCoreKernelError";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { describeKernelRefusal } from "./describeKernelRefusal";

/** Carry a numerical kernel's finding through the public result boundary. */
export function admitKernelResult<Cause extends string>(
  result: IKernelRefusal<Cause>,
): IAutoMovieResult.IFailure<null, IAutoMovieCoreKernelError<Cause>>;
export function admitKernelResult<T, Cause extends string>(
  result: IAutoMovieResult.ISuccess<T, never> | IKernelRefusal<Cause>,
): IAutoMovieResult<T, IAutoMovieCoreKernelError<Cause>, null>;
export function admitKernelResult<T, Cause extends string>(
  result: IAutoMovieResult.ISuccess<T, never> | IKernelRefusal<Cause>,
): IAutoMovieResult<T, IAutoMovieCoreKernelError<Cause>, null> {
  if (result.success) return result;
  return {
    success: false,
    value: null,
    errors: [describeKernelRefusal(result)],
  };
}
