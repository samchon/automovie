import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IFlightCourseRead } from "./IFlightCourseRead";
import { readFlightCourse } from "./readFlightCourse";

/**
 * Solve a course's launch, read at the action's start: the point rises to the
 * apex above `start` and comes down on `end`, or covers both in `duration`.
 *
 * OpenStax University Physics, volume 1, section 4.3: the rise `w = ??2 g h)`
 * to an apex `h`, the flight `T = w / g + ??2 (h - ?y) / g)` to a point `?y`
 * above the start, or `w = ?y / T + g T / 2` for a given `T`. The level
 * velocity covers the level travel `d` over the flight and the push's share of
 * it, `d / (T + lead)`: a push that ends with level speed `u` after a
 * stationary-start quintic of `P` seconds has moved `u P / K` ahead, `K` its
 * speed limit (`JUMP_PUSH_SPEED_LIMIT`), so `lead = P / K`.
 *
 * @param path The course's axis in the authoring tree, for refusals.
 * @returns The course's seconds from `start` to `end`, and its launch
 *   velocity for a push lead in seconds (0 for none).
 */
export function prepareFlightCourse(
  context: IAutoMovieMotionHumanActionContext,
  course: IAutoMovieMotionHumanFlightCourse,
  path: string,
): IAutoMovieResult<
  { seconds: number; velocity: (lead: number) => IAutoMovieVector3 },
  IAutoMovieMotionError,
  null
> {
  const read: ReturnType<typeof readFlightCourse> = readFlightCourse(
    context,
    course,
    path,
  );
  if (!read.success) return read;
  const geometry: IFlightCourseRead = read.value;
  return withContactWarnings({
    success: true,
    value: {
      seconds: geometry.seconds,
      velocity: (lead: number): IAutoMovieVector3 =>
        geometry.travelEntered
          ? { x: geometry.entered.x, y: geometry.w, z: geometry.entered.z }
          : {
              x: geometry.level.x / (geometry.seconds + lead),
              y: geometry.w,
              z: geometry.level.z / (geometry.seconds + lead),
            },
    },
  }, read);
}
