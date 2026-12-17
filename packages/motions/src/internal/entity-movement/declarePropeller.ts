import type {
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionFlightLeg,
  IAutoMovieMotionTravelRate,
} from "@automovie/interface";

import { PROPELLER_SPEEDS } from "./PROPELLER_SPEEDS";
import { climbPower } from "./climbPower";

/**
 * State the engine speed each leg asks for, the cruise speed without legs.
 *
 * The throttle takes 3 s from one setting to the next. The handbook asks for
 * power applied smoothly and continuously, because an abrupt advance yaws the
 * aircraft, and gives no figure.
 *
 * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 6, normal takeoff}
 */
export function declarePropeller(
  link: string,
  course?: Omit<IAutoMovieMotionCourseFlight, "type">,
): IAutoMovieMotionTravelRate {
  return {
    type: "rate",
    link,
    axis: { x: 0, y: 0, z: 1 },
    unit: "rpm",
    change: 3,
    keys:
      course === undefined
        ? [{ at: "start", rate: PROPELLER_SPEEDS.cruise }]
        : [
            {
              at: "start",
              rate:
                course.start.speed === 0
                  ? PROPELLER_SPEEDS.idle
                  : climbPower(course.start.climb),
            },
            ...course.legs.flatMap(
              (
                leg: IAutoMovieMotionFlightLeg,
                index: number,
              ): IAutoMovieMotionTravelRate.IKey[] => {
                switch (leg.type) {
                  case "takeoff":
                    return [{ at: { leg: index }, rate: PROPELLER_SPEEDS.full }];
                  case "flare":
                    return [{ at: { leg: index }, rate: PROPELLER_SPEEDS.idle }];
                  case "climb":
                    return [{ at: { leg: index }, rate: climbPower(leg.angle) }];
                  case "turn":
                    return [{ at: { leg: index }, rate: climbPower(leg.climb ?? 0) }];
                  case "loop":
                  case "roll":
                    return [];
                }
              },
            ),
          ],
  };
}
