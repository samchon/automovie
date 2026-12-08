import type { IAutoMovieResultFailure } from "@automovie/interface";

/** Refuse a foot reading with its reason. */
export function solidSharedCurveRefuseFoot(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
