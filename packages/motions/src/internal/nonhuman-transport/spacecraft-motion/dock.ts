import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a local docking approach to a station's port.
 *
 * @see AutoMovieEngineMotionOrbit.dock
 */
export function dock<Link extends string>(props: AutoMovieMotionSpacecraft.IDock<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
