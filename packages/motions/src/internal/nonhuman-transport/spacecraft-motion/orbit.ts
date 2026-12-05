import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a craft coasting in a central-body orbit.
 *
 * @see AutoMovieEngineMotionOrbit.prepare
 */
export function orbit<Link extends string>(props: AutoMovieMotionSpacecraft.IOrbit<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.prepare> =
    AutoMovieEngineMotionOrbit.prepare(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
