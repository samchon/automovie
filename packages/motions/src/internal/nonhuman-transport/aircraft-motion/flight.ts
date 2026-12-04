import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import { bindEntityRootMotion } from "../bindEntityRootMotion";
import type { AutoMovieMotionAircraft } from "../../../entity/AutoMovieMotionAircraft";

/**
 * Stage a fixed-wing takeoff, flight or landing on authored legs.
 *
 * A straight leg can show a climb, cruise or glider descent. Turn, loop
 * and roll legs set the manoeuvre order. The kernel supplies `leg1Start`
 * and subsequent leg starts, plus `rotate`, `liftoff`, `flare` and
 * `touchdown` when those phases occur. All cues use film seconds.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
 * @param props The entity and its course.
 * @returns The root pose plan, with all rig joints at rest, or the unchanged
 *   flight refusal for the legs, speed, bank, roll, load or touchdown sink.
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
