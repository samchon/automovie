import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction of the second frame seen from the first one.
 *
 * @param axes x, y and z of the first, second and third axis of the second frame, or of
 * their rates.
 */
export function pointAxis(
  axes: Float64Array,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along = (offset: number): number =>
    direction.x * axes[offset]! +
      direction.y * axes[3 +
      offset]! +
      direction.z * axes[6 +
      offset]!;
  return { x: along(0), y: along(1), z: along(2) };
}
