import { AutoMovieEngineMotionOrbit } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";

/**
 * Stage a powered descent to an authored landing pad.
 *
 * @see AutoMovieEngineMotionOrbit.land
 */
export function land<Link extends string>(props: AutoMovieMotionSpacecraft.ILanding<Link>): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.land> =
    AutoMovieEngineMotionOrbit.land(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
