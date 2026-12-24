import type { IAutoMovieStagingResult } from "@automovie/interface";

/** The value of an answer in which a test expects something to be missed, with its findings. */
export function missStaged<Value>(
  answer: IAutoMovieStagingResult<Value, Value>,
): Omit<Extract<IAutoMovieStagingResult<Value, Value>, { readonly success: false }>, "success"> {
  if (!answer.success) return answer;
  throw new Error("The request was answered without an error.");
}
