import {
  AutoMovieCoreMotionRotorcraft,
  AutoMovieCoreQuaternion,
} from "@automovie/core";

import type { AutoMovieMotionRotorcraft } from "../../../primitives/entity/aircraft/AutoMovieMotionRotorcraft";
import type { IRotorcraftResult } from "./IRotorcraftResult";
import { holdEntityPlan } from "../holdEntityPlan";
import { bind } from "./bind";

/**
 * Stage a quadrotor hover or one constant-acceleration flight arc.
 *
 * @see {@link https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/quadrotor/quadrotor_plant.cc | Drake quadrotor plant used by the engine kernel}
 */
export function flight<Link extends string>(
  props: AutoMovieMotionRotorcraft.IFlight<Link>,
): IRotorcraftResult<Link> {
  const { entity, start, course }: AutoMovieMotionRotorcraft.IFlight<Link> = props;
  const flight: ReturnType<typeof AutoMovieCoreMotionRotorcraft.prepare> =
    AutoMovieCoreMotionRotorcraft.prepare(course);
  if (!flight.success) {
    const entry = course.waypoints[0];
    return {
      ...flight,
      value: entry === undefined
        ? null
        : holdEntityPlan(
            entity,
            {
              position: entry.position,
              rotation: AutoMovieCoreQuaternion.prepareFromEuler()({
                order: "YXZ",
                x: 0,
                y: (entry.heading ?? 0) % 360,
                z: 0,
              }),
            },
            start,
          ),
      errors: flight.errors.map((error) => {
        const index: string | undefined = /^waypoints\[(\d+)\]/u.exec(error.axis)?.[1];
        const point = course.waypoints[index === undefined ? 0 : Number(index)];
        return {
          ...error,
          location: {
            subject: entity.id,
            filmTime: start + (point?.time ?? 0),
            ...(point === undefined ? {} : { point: point.position }),
            ...error.location,
          },
        };
      }),
    };
  }
  const value = bind(
    entity,
    start,
    flight.value,
    course.rotors.map(({ link }) => link),
  ).value;
  return { ...flight, value };
}
