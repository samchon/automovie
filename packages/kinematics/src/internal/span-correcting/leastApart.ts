import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { freedomOf } from "../joint-keeping/freedomOf";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { MET } from "../pose-solve/MET";

/**
 * The least time between two solved seconds that the accuracy of a solve can tell apart.
 *
 * A solve closes in on a pose up to a share of the tolerance. The cubic to a pose that is off by `e` after
 * `h` seconds has an acceleration of up to `6 e / h²` from that alone. Nearer than `sqrt(6 e / a)` the poses
 * of a joint that may gain `a` pass its limit by what the solve leaves open, however exact the way is. A root
 * has no limit of its own. What leaves the ground falls with gravity, so that is its measure.
 *
 * @returns Seconds, and 0 where nothing that may move has a measure of its acceleration.
 */
export function leastApart(
  { staging: { gravity, tolerance }, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): number {
  let square: number = 0;
  const hold = (error: number, acceleration: number): void => {
    if (acceleration > 0) square = Math.max(square, (6 * MET * error) / acceleration);
  };
  for (const { body, root, coordinates } of unknowns) {
    const { rig } = bodies[body]!;
    if (root) hold(tolerance.distance, AutoMovieGeometryVector3.length(gravity));
    for (const coordinate of coordinates)
      hold(
        coordinateTolerance(rig, coordinate, tolerance),
        freedomOf(rig, coordinate)?.acceleration ?? 0,
      );
  }
  return Math.sqrt(square);
}
