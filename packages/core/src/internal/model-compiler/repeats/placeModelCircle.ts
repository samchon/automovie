import type { IAutoMovieModelCourseCircle } from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";

/**
 * Turn copies by equal shares of a circle.
 *
 * Copy `i` is turned by `angular_range / count * i`, without the end of the
 * range, as `PolarLocations` of build123d `fce780c8c0`
 * (`src/build123d/build_common.py`) turns them; a clockwise circle is its range
 * of -360 degrees.
 */
export function placeModelCircle(
  { clockwise = false }: IAutoMovieModelCourseCircle,
  count: number,
): IModelCoursePlace[] {
  const range: number = clockwise ? -360 : 360;
  return Array.from({ length: count }, (_: unknown, i: number) => ({
    position: { x: 0, y: 0, z: 0 },
    heading: (range * i) / count,
  }));
}
