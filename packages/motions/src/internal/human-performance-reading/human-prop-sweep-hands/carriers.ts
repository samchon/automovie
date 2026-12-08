import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/*
 * The hands a prop's flight sweep reads (`HumanPropSweep`): a collider read
 * only until a handback, the sides a handback names, a prop held still, the
 * carriers that bear a prop over a span, and whether any action launches a
 * prop.
 */

/**
 * The people's grips that carry a prop over a sweep, when people's grips are
 * all that move it: none when it moves by itself, rides another prop or a
 * line pulls it.
 */
export function carriers(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPerformanceState.IGrip[] {
  if (
    prop.motion !== undefined ||
    prop.mounted !== undefined ||
    prop.soft !== undefined ||
    self.props.some(
      ({ prop: other }): boolean =>
        other.tethers?.some(
          (line: IAutoMovieMotionHumanTether): boolean =>
            line.to.prop === prop.subject,
        ) === true,
    )
  )
    return [];
  const spanned: IAutoMovieMotionHumanPerformanceState.IGrip[] = grips.filter(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
      grip.start < end && grip.end > start,
  );
  return spanned.some(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
      grip.mount !== undefined,
  )
    ? []
    : spanned;
}
