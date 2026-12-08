import { AutoMovieEngineMotionRotorcraft } from "@automovie/engine";

import type { AutoMovieMotionRotorcraft } from "../../../entity/AutoMovieMotionRotorcraft";
import { bind } from "./bind";

/**
 * Stage a quadrotor hover or one constant-acceleration flight arc.
 *
 * @see {@link https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/quadrotor/quadrotor_plant.cc | Drake quadrotor plant used by the engine kernel}
 */
export function flight<Link extends string>(
  props: AutoMovieMotionRotorcraft.IFlight<Link>,
): AutoMovieMotionRotorcraft.IResult<Link> {
  const { entity, start, course }: AutoMovieMotionRotorcraft.IFlight<Link> = props;
  const flight: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare(course);
  if (!flight.success) return flight;
  return bind(
    entity,
    start,
    flight.value,
    course.rotors.map(({ link }) => link),
  );
}
