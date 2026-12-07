import { AutoMovieEngineMotionOrbit } from "@automovie/engine";

import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";

/**
 * Stage a launch and gravity turn from a level pad.
 *
 * @see AutoMovieEngineMotionOrbit.ascend
 */
export function launch<Link extends string>(
  props: AutoMovieMotionSpacecraft.ILaunch<Link>,
): AutoMovieMotionSpacecraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionOrbit.ascend> =
    AutoMovieEngineMotionOrbit.ascend(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
