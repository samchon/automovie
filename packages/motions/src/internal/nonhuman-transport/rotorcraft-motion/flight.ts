import { AutoMovieEngineMotionRotorcraft } from "@automovie/engine";
import type { AutoMovieMotionRotorcraft } from "../../../entity/AutoMovieMotionRotorcraft";
import { bind } from "./bind";

/**
 * Stage a quadrotor hover or one constant-acceleration flight arc.
 *
 * Use repeated positions for a hover. A moving arc needs both endpoint
 * velocities and every waypoint must lie on the same arc. One heading
 * applies throughout. The prepared blade angles become unwrapped joint
 * travels in degrees. Both the body and blades hold their endpoint poses
 * outside the plan. `waypoint1` and later cues are shifted to film seconds.
 *
 * @see {@link https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/quadrotor/quadrotor_plant.cc | Drake quadrotor plant used by the engine kernel}
 * @param props The rig, film start and local flight course.
 * @returns The body and blade pose plan or the unchanged kernel refusal
 *   for waypoint timing or geometry, tilt, thrust or rotor configuration.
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
