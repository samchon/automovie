import type { IAutoMovieConicArcField } from "@automovie/interface";

/** Convert a numeric admission failure to its named failure record. */
export function failure(detail: string): IAutoMovieConicArcField.IFailure {
  return { success: false, detail };
}
