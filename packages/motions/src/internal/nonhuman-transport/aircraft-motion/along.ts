import { AutoMovieEngineMotionFlight } from "@automovie/engine";

import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";

/**
 * Stage a banked pass along an already timed trajectory.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
 */
export function along<Link extends string>(props: AutoMovieMotionAircraft.IAlong<Link>): AutoMovieMotionAircraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionFlight.along> =
    AutoMovieEngineMotionFlight.along(props);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
