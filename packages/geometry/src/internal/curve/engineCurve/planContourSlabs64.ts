import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import type {
  IAutoMoviePlanContourSlabs64Props,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Props";
import type {
  IAutoMoviePlanContourSlabs64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Ring";
import type {
  IAutoMoviePlanContourSlabs64Slab,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Slab";
import type {
  IAutoMoviePreparedContourEvent64,
} from "../../../geometry/curve/IAutoMoviePreparedContourEvent64";
import { admitContourIntervals64 } from "./admitContourIntervals64";
import { explicitContourGroups64 } from "./explicitContourGroups64";
import { prepareContourEventBrackets64 } from "./prepareContourEventBrackets64";

/**
 * Plan contour slabs from the declared incidence.
 *
 * Exact event brackets and local loop ordinals own each group. Missing or
 * conflicting partitions stay diagnosed gaps.
 */
export function planContourSlabs64(
  props: IAutoMoviePlanContourSlabs64Props,
  sourceOrdinalBySlab?: Map<number, number>,
  intervalSlabs?: readonly (number | undefined)[],
): IAutoMoviePlanContourSlabs64Slab[] {
  const intervals: Map<number, IAutoMovieContourLoft64.IInterval> =
    admitContourIntervals64(props, sourceOrdinalBySlab, intervalSlabs);
  const between: ReturnType<typeof prepareContourEventBrackets64> =
    prepareContourEventBrackets64(props.declaredEvents);
  return props.rings.slice(1).map(
    (
      above: IAutoMoviePlanContourSlabs64Ring[],
      i: number,
    ): IAutoMoviePlanContourSlabs64Slab => {
      const interval: IAutoMovieContourLoft64.IInterval = intervals.get(i + 1)!;
      const own: readonly number[] = between(
        interval.beforeMm,
        interval.afterMm,
      );
      return {
        k: i + 1,
        groups: explicitContourGroups64(
          interval,
          props.rings[i]!,
          above,
          own.map(
            (at: number): IAutoMoviePreparedContourEvent64 => props.events[at]!,
          ),
          own.map(
            (at: number): IAutoMovieContourLoft64.IEvent =>
              props.declaredEvents[at]!,
          ),
        ),
      };
    },
  );
}
