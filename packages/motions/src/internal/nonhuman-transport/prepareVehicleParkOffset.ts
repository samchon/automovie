import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";

import type { IVehiclePark } from "./IVehiclePark";
import type { IPark } from "./prepareVehicleParkOffset-operations/IPark";

/**
 * The crank's total parking correction at an uncorrected angle. Completed
 * parks contribute a fixed prefix, and the active park follows the
 * minimum-jerk profile (Flash and Hogan 1985) over its available angle.
 */
export function prepareVehicleParkOffset(
  parks: readonly IVehiclePark[],
): (angle: number) => number {
  let offset: number = 0;
  const prepared: IPark[] = parks.map((park: IVehiclePark): IPark => {
    const before: number = offset;
    offset += park.delta;
    return { ...park, before, after: offset, span: park.end - park.start };
  });
  const entered: (angle: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      prepared.length,
      (index: number): number => prepared[index]!.start,
    );
  const { share }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (angle: number): number => {
    const park: IPark | undefined = prepared[entered(angle) - 1];
    if (park === undefined) return 0;
    return angle >= park.end
      ? park.after
      : park.before + park.delta * share((angle - park.start) / park.span);
  };
}
