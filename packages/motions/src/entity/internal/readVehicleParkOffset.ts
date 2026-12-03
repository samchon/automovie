import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";

import type { IVehiclePark } from "./IVehiclePark";

/*
 * The crank's total parking correction at an uncorrected angle. Completed
 * parks contribute a fixed prefix, and the active park follows the
 * minimum-jerk profile (Flash and Hogan 1985) over its available angle.
 */
export function prepareVehicleParkOffset(
  parks: readonly IVehiclePark[],
): (angle: number) => number {
  let offset: number = 0;
  const prepared: IPark[] = parks.map(
    (park: IVehiclePark): IPark => {
      const before: number = offset;
      offset += park.delta;
      return { ...park, before, after: offset, span: park.end - park.start };
    },
  );
  const entered: (angle: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      prepared.length,
      (index: number): number => prepared[index]!.start,
    );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (angle: number): number => {
    const park: IPark | undefined = prepared[entered(angle) - 1];
    if (park === undefined) return 0;
    return angle >= park.end
      ? park.after
      : park.before + park.delta * share((angle - park.start) / park.span);
  };
}

/* A park's ends, length and correction, prepared. */
interface IPark extends IVehiclePark {
  before: number;
  after: number;
  span: number;
}
