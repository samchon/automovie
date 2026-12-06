import type { IAutoMovieResultFailure } from "@automovie/interface";

export function createConstructionWidthsFailure(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
