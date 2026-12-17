import type { IAutoMovieModelCourseOffset } from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";

/**
 * Shift each copy by one step more than the copy before it.
 *
 * The step is the `offset` of `replicate` in MuJoCo `da8449a12f`
 * (`src/xml/xml_native_reader.cc`), which multiplies it by the copy's number.
 *
 * @throws {Error} If the step is not finite.
 */
export function placeModelOffset(
  { offset: { x = 0, y = 0, z = 0 } }: IAutoMovieModelCourseOffset,
  count: number,
): IModelCoursePlace[] {
  if (!(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)))
    throw new Error(`its step of ${x}, ${y}, ${z} m is not finite`);
  return Array.from({ length: count }, (_: unknown, i: number) => ({
    position: { x: i * x, y: i * y, z: i * z },
    heading: 0,
  }));
}
