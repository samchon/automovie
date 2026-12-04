import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import type { AutoMovieMotionBird } from "../../../entity/AutoMovieMotionBird";
import { bindWings } from "./bindWings";

/**
 * Fly a bird with an authored course and a flapping or spread-wing pose.
 *
 * The wing kernel owns the harmonic stroke, frequency and intermittent
 * timing (Pennycuick 1990, DOI 10.1242/jeb.150.1.171, and Tobalske 2007,
 * DOI 10.1242/jeb.000273). To stage soaring, supply the course's climbing
 * or banked legs and the `soar` wing mode. The trajectory is prescribed by
 * the caller, including any climb sustained by an updraft.
 *
 * @param props The bird, its wing motion and the course.
 * @returns The pose plan or the first refusal from course or wing binding.
 */
export function flight<Link extends string>(
  props: AutoMovieMotionBird.IFlight<Link>,
): AutoMovieMotionBird.IFlightResult<Link> {
  const course: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
    AutoMovieEngineMotionFlight.prepare(props.course);
  return course.success ? bindWings(props, course.value) : course;
}
