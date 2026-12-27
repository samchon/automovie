import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Speed of the fastest link of a body, with its turn taken over the whole size of the
 * body, metres per second. The body as a whole is no faster, whatever its masses are.
 *
 * @param velocities Six numbers for each link, as a sample of the motion gives them.
 */
export function fastestLink(velocities: Float64Array, size: number): number {
  let most: number = 0;
  for (let i: number = 0; i < velocities.length; i += 6)
    most = Math.max(
      most,
      AutoMovieGeometryMath.hypot(
        velocities[i]!,
        velocities[i + 1]!,
        velocities[i + 2]!,
      ) +
        size *
          AutoMovieGeometryMath.radians(
            AutoMovieGeometryMath.hypot(
              velocities[i + 3]!,
              velocities[i + 4]!,
              velocities[i + 5]!,
            ),
          ),
    );
  return most;
}
