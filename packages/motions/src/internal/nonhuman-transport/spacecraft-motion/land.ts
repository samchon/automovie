import { AutoMovieCoreMotionOrbit } from "@automovie/core";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import type { ISpacecraftResult } from "./ISpacecraftResult";
import { bindSpacecraftCourse } from "./bindSpacecraftCourse";

/**
 * Stage a powered descent to an authored landing pad.
 *
 * @see AutoMovieCoreMotionOrbit.land
 */
export function land<Link extends string>(
  props: AutoMovieMotionSpacecraft.ILanding<Link>,
): ISpacecraftResult<Link> {
  const course: ReturnType<typeof AutoMovieCoreMotionOrbit.land> =
    AutoMovieCoreMotionOrbit.land(props.course);
  return bindSpacecraftCourse(props.entity, course, {
    point: props.course.from.position,
    filmTime: props.course.start,
  });
}
