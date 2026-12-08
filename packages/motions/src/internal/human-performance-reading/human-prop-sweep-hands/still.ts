import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareHumanPerformanceProp } from "../prepareHumanPerformanceProp";

/**
 * A prop's frame when it stands still over a sweep: nothing moves it by
 * itself, wears it, mounts it, pulls it on a line, and no grip holds it in
 * the span (a fixture's grips bear on it and never carry it). Undefined when
 * it may move.
 */
export function still(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  start: number,
  end: number,
): IAutoMovieRigidTransform | undefined {
  if (
    prop.motion !== undefined ||
    prop.worn !== undefined ||
    prop.mounted !== undefined ||
    prop.soft !== undefined
  )
    return undefined;
  for (const { prop: other } of self.props)
    if (
      other.tethers?.some(
        (line: IAutoMovieMotionHumanTether): boolean =>
          line.to.prop === prop.subject,
      )
    )
      return undefined;
  if (
    prop.fixed !== true &&
    grips.some(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        grip.start < end && grip.end > start,
    )
  )
    return undefined;
  return prepareHumanPerformanceProp(self, prop.subject)(start);
}
