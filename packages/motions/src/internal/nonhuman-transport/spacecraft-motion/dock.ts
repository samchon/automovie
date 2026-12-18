import { AutoMovieCoreMotionOrbit } from "@automovie/core";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import type { ISpacecraftResult } from "./ISpacecraftResult";
import { bindSpacecraftCourse } from "./bindSpacecraftCourse";

/**
 * Stage a local docking approach to a station's port.
 *
 * @see AutoMovieCoreMotionOrbit.dock
 */
export function dock<Link extends string>(
  props: AutoMovieMotionSpacecraft.IDock<Link>,
): ISpacecraftResult<Link> {
  const course: ReturnType<typeof AutoMovieCoreMotionOrbit.dock> =
    AutoMovieCoreMotionOrbit.dock(props.course);
  const { from, start, attitude } = props.course;
  return bindSpacecraftCourse(
    props.entity,
    course,
    { point: from.position, filmTime: start },
    attitude === undefined ? undefined : () => attitude,
  );
}
