import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IVehiclePark } from "./IVehiclePark";

/*
 * The crank's total parking correction at a second: each park's share on
 * the minimum-jerk profile (Flash and Hogan 1985), which never falls, so a
 * correction under half a turn over a revolution keeps the crank forward.
 */
export function readVehicleParkOffset(
  parks: readonly IVehiclePark[],
  seconds: number,
): number {
  let total: number = 0;
  for (const park of parks) {
    if (seconds >= park.to || park.to <= park.from) {
      if (seconds >= park.from) total += park.delta;
      continue;
    }
    total +=
      park.delta *
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - park.from) / (park.to - park.from),
      );
  }
  return total;
}
