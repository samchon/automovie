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
): (x: readonly (readonly (readonly number[])[])[]) => IHumanArmTrajectoryKnotRates {
  const rates: ReturnType<typeof prepareHumanArmKnotRates> = prepareHumanArmKnotRates(
    context.times,
  );
  const project: ReturnType<typeof prepareHumanArmTrajectoryRateProjection> =
    prepareHumanArmTrajectoryRateProjection(context, "owned");
  return (x: readonly (readonly (readonly number[])[])[]): IHumanArmTrajectoryKnotRates =>
    project(x, rates(x));
}
