import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../../body-kinematics/HUMAN_POSTURE_KNEE";
import type { IOneFootRootCourse } from "../../jump/IOneFootRootCourse";
import { prepareHumanPostureShort } from "../../jump/prepareHumanPostureShort";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import {
  type ILandingDescentCourse,
  prepareLandingDescent,
} from "./prepareLandingDescent";

/** A one-footed touchdown. */
export interface IFlightLandOneFoot {
  /** The root at the touchdown, metres. */
  readonly root: IAutoMovieVector3;

  /** Its velocity there, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** The bearing hip at the touchdown, metres. */
  readonly hip: IAutoMovieVector3;

  /** The planted ankle, metres. */
  readonly ankle: IAutoMovieVector3;

  /** The planted sole, metres. */
  readonly sole: IAutoMovieVector3;

  /** Seconds of the touchdown and of the rest on the performer's clock. */
  readonly start: number;
  readonly end: number;

  /** The knee's deepest flexion, degrees; the source's travel when absent. */
  readonly depth?: number;
}

/**
 * Bring the root of a one-footed landing to rest over the bearing sole.
 *
 * The body comes to rest above its foot, where a pendulum with zero orbital
 * energy stops (Roscia et al. 2023, section II), by
 * {@link prepareLandingDescent}.
 *
 * @param body The performer's body.
 * @param landing The touchdown and the clock.
 * @param filmTime The film second of the touchdown, for the findings.
 * @returns The root's course, or a finding for a touchdown that is already at
 *   the depth it may reach.
 */
export function prepareFlightLandOneFootCourse(
  body: IAutoMovieMotionHumanBody,
  landing: IFlightLandOneFoot,
  filmTime: number,
): IAutoMovieResult<IOneFootRootCourse, IAutoMovieMotionError, null> {
  const { root, velocity, hip, ankle, sole, start, end, depth }: IFlightLandOneFoot =
    landing;
  const short: ReturnType<typeof prepareHumanPostureShort> =
    prepareHumanPostureShort(body);
  const over: IAutoMovieVector3 = { x: sole.x - root.x, y: 0, z: sole.z - root.z };
  const lowered: number = short(HUMAN_POSTURE_KNEE)(
    AutoMovieCoreVector3.add(hip, over),
    ankle,
  );
  const rest: IAutoMovieVector3 = {
    x: sole.x,
    y: root.y - Math.max(0, lowered),
    z: sole.z,
  };
  const travel: number = depth === undefined
    ? prepareLandingDescent.TRAVEL * body.measure.hipHeight
    : rest.y - root.y + short(depth)(hip, ankle);
  const course: ILandingDescentCourse | null = prepareLandingDescent({
    root,
    velocity,
    rest,
    travel,
    seconds: end - start,
  });
  if (course === null)
    return refuseFlightLanding(
      "depth",
      depth ?? travel,
      "touchdown is already at the depth the landing may reach",
      filmTime,
      root,
    );
  return {
    success: true,
    value: {
      bottom: start + (course.bottom ?? end - start),
      position: (t: number): IAutoMovieVector3 =>
        course.position(Math.max(0, t - start)),
      rock: (): number => 0,
    },
  };
}
