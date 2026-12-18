import { AutoMovieCoreMotionOrbit } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCourseOrbit,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { bindCoursePlan } from "./bindCoursePlan";

/**
 * Coast on a conic about the central body.
 *
 * Kepler's equation and the state's classical elements come from
 * `AutoMovieCoreMotionOrbit`, after poliastro `21fd771`,
 * `src/poliastro/core/elements.py`, `coe2rv` and `rv2coe`. The kernel refuses a
 * parabola and a semi-major axis of the wrong sign.
 */
export function prepareOrbitCourse(
  { entry, epoch, mu }: IAutoMovieMotionCourseOrbit,
  location: IAutoMovieErrorLocation,
): MovementResult<IMovementRoot> {
  if (!("position" in entry))
    return bindCoursePlan(
      AutoMovieCoreMotionOrbit.prepare({ elements: entry, epoch, mu }),
      location,
    );
  const elements: ReturnType<
    ReturnType<typeof AutoMovieCoreMotionOrbit.prepareElements>
  > = AutoMovieCoreMotionOrbit.prepareElements(mu)(entry);
  return elements.success
    ? bindCoursePlan(
        AutoMovieCoreMotionOrbit.prepare({ elements: elements.value, epoch, mu }),
        location,
      )
    : locateMovementFindings(elements, "$input.course.entry", location);
}
