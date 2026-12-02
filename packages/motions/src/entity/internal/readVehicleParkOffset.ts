import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { IVehiclePark } from "./IVehiclePark";

/*
 * The crank's total parking correction at a time: each park's ratio on the
 * minimum-jerk profile (Flash and Hogan 1985), which never falls, so a
 * correction under half a turn over a revolution keeps the crank forward.
 * The parks known when it is prepared are the parks it reads.
 */
export function prepareVehicleParkOffset(
  parks: readonly IVehiclePark[],
): (t: number) => number {
  // Each park's ends and length, and whether it has no length, are fixed.
  const prepared: IPark[] = parks.map(
    (park: IVehiclePark): IPark => ({
      start: park.start,
      end: park.end,
      length: park.end - park.start,
      empty: park.end <= park.start,
      delta: park.delta,
    }),
  );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    let total: number = 0;
    for (const park of prepared) {
      if (t >= park.end || park.empty) {
        if (t >= park.start) total += park.delta;
        continue;
      }
      total += park.delta * share((t - park.start) / park.length);
    }
    return total;
  };
}

/* A park's ends, length and correction, prepared. */
interface IPark {
  start: number;
  end: number;
  length: number;
  empty: boolean;
  delta: number;
}
