import type { IAutoMovieConicArcField } from "@automovie/interface";

/*
 * Convert numerical admission into the existing named failure record.
 */
export function failure(detail: string): IAutoMovieConicArcField.IFailure {
  return { success: false, detail };
}
