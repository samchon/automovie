import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRateRun } from "../joint-keeping/IRateRun";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import type { IAskedDuration } from "./IAskedDuration";
import { boundPieces } from "./boundPieces";

/**
 * Bound the times between the keys of a rate by the greatest acceleration of its coordinate.
 *
 * A coordinate that runs at a rate arrives nowhere, so it asks for no time else. Its ramps
 * are stated seconds, and a rate that is above the greatest speed is one that its author
 * wants: both are played, and the check of the movement tells the limit.
 */
export function boundRateKeys(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  runs: readonly IRateRun[],
): readonly IAskedDuration[] {
  return runs.flatMap(
    ({ statement, body, coordinate, rate }): readonly IAskedDuration[] => {
      const { id, rig } = staging.bodies[body]!;
      const { acceleration: limit } = coordinateLimits(id, rig, coordinate);
      if (limit === null) return [];
      const { moments } = staging.statements[statement]!;
      return boundPieces({
        statement,
        curve: rate,
        begin: 0,
        moments,
        seconds,
        limit,
        tolerance: staging.staging.tolerance.time,
      });
    },
  );
}
