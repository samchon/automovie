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
import { admitContourIntervals64 } from "./admitContourIntervals64";
import { explicitContourGroups64 } from "./explicitContourGroups64";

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
  return props.rings.slice(1).map(
    (
      above: IAutoMoviePlanContourSlabs64Ring[],
      i: number,
    ): IAutoMoviePlanContourSlabs64Slab => ({
      k: i + 1,
      groups: explicitContourGroups64(
        intervals.get(i + 1)!,
        props.rings[i]!,
        above,
        props.events,
        props.declaredEvents,
      ),
    }),
  );
}
