import { AutoMovieCoreMotionOrbit } from "@automovie/core";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import type { ISpacecraftResult } from "./ISpacecraftResult";
import { bindSpacecraftCourse } from "./bindSpacecraftCourse";

/**
 * Stage a craft coasting in a central-body orbit.
 *
 * @see AutoMovieCoreMotionOrbit.prepare
 */
export function orbit<Link extends string>(
  props: AutoMovieMotionSpacecraft.IOrbit<Link>,
): ISpacecraftResult<Link> {
  const course: ReturnType<typeof AutoMovieCoreMotionOrbit.prepare> =
    AutoMovieCoreMotionOrbit.prepare(props.course);
  return bindSpacecraftCourse(props.entity, course, {
    filmTime: props.course.epoch,
  });
}
