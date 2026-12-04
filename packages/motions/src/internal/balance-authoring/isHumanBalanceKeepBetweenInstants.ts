import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * Whether a keep names two instants rather than a declared window.
 */
export function isHumanBalanceKeepBetweenInstants<Instant extends string>(
  props:
    | IAutoMovieMotionHumanBalance.IKeep<Instant>
    | IAutoMovieMotionHumanBalance.IKeepWindow,
): props is IAutoMovieMotionHumanBalance.IKeep<Instant> {
  return props.window === undefined;
}
