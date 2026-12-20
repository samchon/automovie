import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const length = AutoMovieGeometryVector3.length;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * The largest speed of one participant relative to another, or a lone
 * participant's speed against the still world.
 */
export function closingSpeed(velocities: readonly IAutoMovieVector3[]): number {
  if (velocities.length === 1) return length(velocities[0]!);
  let fastest: number = 0;
  for (let i: number = 0; i < velocities.length; ++i)
    for (let j: number = i + 1; j < velocities.length; ++j)
      fastest = Math.max(
        fastest,
        length(
          subtract(velocities[i]!, velocities[j]!),
        ),
      );
  return fastest;
}
