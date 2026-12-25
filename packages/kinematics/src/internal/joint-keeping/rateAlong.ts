import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IArrival } from "../target-solving/IArrival";

/**
 * The rate of a freedom in a pose along the way that it has come, per second. It is negative
 * for one that arrives from the other side.
 *
 * A root counts by its shift, or by its turn when it has not been shifted at all.
 */
export function rateAlong(
  pose: IAutoMovieResolvedPose,
  { body, freedom, way }: IArrival,
): number {
  const own: IAutoMovieResolvedPose.IBody = pose.bodies.find(
    (one) => one.body === body,
  )!;
  if (freedom !== "root")
    return Math.sign(way[0]!) *
    (own.rates?.[freedom] ??
    0);
  if (own.velocity === null) return 0;
  const shift = { x: way[0]!, y: way[1]!, z: way[2]! };
  const turn = { x: way[3]!, y: way[4]!, z: way[5]! };
  const [length, along] =
    AutoMovieGeometryVector3.length(shift) > 0
      ? [
          AutoMovieGeometryVector3.length(shift),
          AutoMovieGeometryVector3.dot(own.velocity.linear, shift),
        ]
      : [
          AutoMovieGeometryVector3.length(turn),
          AutoMovieGeometryVector3.dot(own.velocity.angular, turn),
        ];
  return length === 0 ? 0 : along / length;
}
