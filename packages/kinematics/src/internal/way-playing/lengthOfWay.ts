import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IArrival } from "../target-solving/IArrival";

/**
 * How far a freedom has come, in metres or degrees.
 *
 * A root counts by its shift, or by its turn when it has not been shifted at all.
 */
export function lengthOfWay(
  { freedom, way }: Pick<IArrival, "freedom" | "way">,
): number {
  if (freedom !== "root") return Math.abs(way[0]!);
  const shift: number = AutoMovieGeometryVector3.length({
    x: way[0]!,
    y: way[1]!,
    z: way[2]!,
  });
  return shift > 0
    ? shift
    : AutoMovieGeometryVector3.length({ x: way[3]!, y: way[4]!, z: way[5]! });
}
