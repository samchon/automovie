import type { IAutoMovieModelCourseHelix } from "@automovie/interface";

import type { IModelCoursePlace } from "./IModelCoursePlace";

/**
 * Turn and raise each copy by one step more than the copy before it.
 *
 * The two steps are the `euler` and the `offset` of `replicate` in MuJoCo
 * `da8449a12f` (`src/xml/xml_native_reader.cc`), both about and along one axis.
 * It multiplies the angle by the copy's number and adds the offsets up in the
 * turned frames, where a turn about the rise leaves their sum a product too.
 *
 * @throws {Error} If a step is not finite.
 */
export function placeModelHelix(
  { angle, rise }: IAutoMovieModelCourseHelix,
  count: number,
): IModelCoursePlace[] {
  if (!(Number.isFinite(angle) && Number.isFinite(rise)))
    throw new Error(`its steps of ${angle} degrees and ${rise} m are not finite`);
  return Array.from({ length: count }, (_: unknown, i: number) => ({
    position: { x: 0, y: i * rise, z: 0 },
    heading: i * angle,
  }));
}
