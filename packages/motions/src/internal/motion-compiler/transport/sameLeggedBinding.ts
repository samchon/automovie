import type {
  IAutoMovieMotionLeggedSupportBinding,
  IAutoMovieMotionLeggedTimingBinding,
} from "@automovie/interface";

/** Compare immutable bindings within the same owner and operation occurrence. */
export function sameLeggedBinding(
  prior: IAutoMovieMotionLeggedTimingBinding | IAutoMovieMotionLeggedSupportBinding,
  next: IAutoMovieMotionLeggedTimingBinding | IAutoMovieMotionLeggedSupportBinding,
): boolean {
  return prior.type === next.type &&
    prior.name === next.name &&
    Object.is(prior.generation, next.generation) &&
    prior.value === next.value;
}
