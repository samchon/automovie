import type { IAutoMovieMotionFlightImpact } from "@automovie/interface";

import type { IFlightImpact } from "./IFlightImpact";

/** Publish a detached incoming sample while retaining the private bounce witness. */
export function projectFlightImpact(
  hit: IFlightImpact | null,
): IAutoMovieMotionFlightImpact | null {
  if (hit === null) return null;
  return {
    id: hit.id,
    time: hit.time,
    point: { ...hit.point },
    normal: { ...hit.normal },
    before: {
      position: { ...hit.before.position },
      velocity: { ...hit.before.velocity },
    },
  };
}
