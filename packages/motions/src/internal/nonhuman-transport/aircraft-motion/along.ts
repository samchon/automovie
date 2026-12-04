import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";

/**
 * Stage a banked pass along an already timed trajectory.
 *
 * Author a trajectory transition where bank should change gradually.
 * The entity plan keeps the trajectory's film clock and named instants.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
 * @param props The entity, prepared trajectory and optional bank limit.
 * @returns The root pose plan, with all rig joints at rest, or the unchanged
 *   bank refusal when a declared bend exceeds the limit.
 */
export function along<Link extends string>(props: AutoMovieMotionAircraft.IAlong<Link>): AutoMovieMotionAircraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionFlight.along> =
    AutoMovieEngineMotionFlight.along(props);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
