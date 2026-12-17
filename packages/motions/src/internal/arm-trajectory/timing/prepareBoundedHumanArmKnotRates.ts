import {
  prepareHumanArmTrajectoryRateProjection,
} from "../solver/prepareHumanArmTrajectoryRateProjection";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotRates } from "./prepareHumanArmKnotRates";

/**
 * Prepare the laid trajectory's rates within the arm's native continuous ROM.
 *
 * @param context The knot clock and the native coordinate ranges.
 * @returns The reader of the shared rates for admission and playback, at
 *   each arm's coordinates at each knot.
 */
export function prepareBoundedHumanArmKnotRates(
  context: Parameters<typeof prepareHumanArmTrajectoryRateProjection>[0],
): (
  x: readonly (readonly (readonly number[])[])[],
) => IHumanArmTrajectoryKnotRates {
  // A refused transport may never reach playback or timing. Factor this
  // immutable clock only at its first request, then solve each new path.
  let rates: ReturnType<typeof prepareHumanArmKnotRates> | undefined;
  let project: ReturnType<typeof prepareHumanArmTrajectoryRateProjection> | undefined;
  return (
    x: readonly (readonly (readonly number[])[])[],
  ): IHumanArmTrajectoryKnotRates => {
    rates ??= prepareHumanArmKnotRates(context.times);
    project ??= prepareHumanArmTrajectoryRateProjection(context, "owned");
    return project(x, rates(x));
  };
}
