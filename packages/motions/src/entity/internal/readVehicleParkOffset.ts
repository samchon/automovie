import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IVehiclePark } from "./IVehiclePark";

/*
 * The crank's total parking correction at a time: each park's share on the
 * minimum-jerk profile (Flash and Hogan 1985), which never falls, so a
 * correction under half a turn over a revolution keeps the crank forward.
 */
export function prepareVehicleParkOffset(
  parks: readonly IVehiclePark[],
): (t: number) => number {
  return (t: number): number => {
    let total: number = 0;
    for (const park of parks) {
      if (t >= park.to || park.to <= park.from) {
        if (t >= park.from) total += park.delta;
        continue;
      }
      total +=
        park.delta *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (t - park.from) / (park.to - park.from),
        );
    }
    return total;
  };
}
