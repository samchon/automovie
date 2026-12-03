import type {
  IAutoMovieFreeFallResult,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

export function empty(
  collector: IAutoMovieViolationCollector,
): IAutoMovieFreeFallResult {
  return {
    validation: collector.toValidation(),
    events: [],
    trajectory: null,
  };
}
