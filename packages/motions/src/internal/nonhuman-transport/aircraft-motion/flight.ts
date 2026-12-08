import { AutoMovieEngineMotionFlight } from "@automovie/engine";

import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";

/**
 * Stage a fixed-wing takeoff, flight or landing on authored legs.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
 */
export function flight<Link extends string>(
  props: AutoMovieMotionAircraft.IFlight<Link>,
): AutoMovieMotionAircraft.IResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
    AutoMovieEngineMotionFlight.prepare(props.course);
  return course.success
    ? bindEntityRootMotion(props.entity, course.value)
    : course;
}
