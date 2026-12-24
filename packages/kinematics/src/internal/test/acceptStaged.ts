import type { IAutoMovieStagingResult } from "@automovie/interface";

/** The value of an answer that a test needs, or an error with its first findings. */
export function acceptStaged<Value>(answer: IAutoMovieStagingResult<Value, unknown>): Value {
  if (answer.success) return answer.value;
  throw new Error(answer.errors.slice(0, 3).map((error) => `${error.producer}: ${error.reason}`).join("\n"));
}
