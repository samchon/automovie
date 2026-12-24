import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseStates,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTravelRate,
  IAutoMovieMotionTravelRotors,
} from "@automovie/interface";

// Drake a09e1934 examples/quadrotor/quadrotor_plant.cc. A level craft
// can translate vertically with equal thrust if the arms and reaction
// torques balance. Determine acceleration from the boundary conditions,
// then check every intermediate constraint before accepting constant lift.
export function prepareRotorLift(
  course: IAutoMovieMotionCourseStates,
  drive: IAutoMovieMotionTravelRotors,
) {
  const { states, pull, limits = {}, start: epoch = 0 } = course;
  const first = states[0], last = states.at(-1);
  const { mass, inertia, rotors } = drive;
  if (!first?.velocity || first.time === undefined || last?.time === undefined ||
      pull?.type !== "uniform" || !rotors.length || !(limits.tilt === undefined ||
        limits.tilt >= 0) ||
      Object.entries(limits).some(([key, value]) => key !== "tilt" && value !== undefined)) return null;
  const gravity = pull.gravity ?? Gravity.STANDARD;
  const start = epoch + first.time, end = epoch + last.time;
  const duration = end - start;
  const v = first.velocity.y;
  const origin = first.position;
  const acceleration = 2 * ((last.position.y -
    origin.y) / duration -
    v) /
    duration;
  const thrust = mass * (gravity + acceleration) / rotors.length;
  if (![gravity, duration, mass, inertia.x, inertia.y, inertia.z, thrust].every((
    x,
  ) => x > 0 && Number.isFinite(x)) ||
      ![start, end, origin.x, origin.z, first.heading ?? 0].every(Number.isFinite)) return null;
  const y = (dt: number) => origin.y + dt * (v + dt * acceleration / 2);
  let previous = -Infinity;
  const instants: { time: number; label: string }[] = [];
  for (const [i, state] of states.entries()) {
    if (state.time === undefined || state.approach || state.rotation || state.pitch ||
        (state.heading ?? first.heading) !== first.heading) return null;
    const time = epoch + state.time;
    const dt = time - start;
    if (!(time >
      previous) || state.position.x !== origin.x || state.position.z !== origin.z ||
        state.position.y !== y(dt) || (state.velocity && (state.velocity.x !== 0 || state.velocity.z !== 0 ||
          state.velocity.y !== v + acceleration * dt))) return null;
    previous = time;
    instants.push({ time, label: "waypoint" + i });
  }
  let x = 0, z = 0, yaw = 0;
  const rates: IAutoMovieMotionTravelRate[] = [];
  for (const rotor of rotors) {
    const rate = Math.sqrt(thrust / rotor.thrust);
    if (![rotor.speed, rotor.thrust, rotor.moment, rate].every((n) => n > 0 && Number.isFinite(n)) ||
        rate > rotor.speed || !Number.isFinite(rotor.position.y)) return null;
    const sign = rotor.spin === "clockwise" ? -1 : 1;
    x += rotor.position.x;
    z += rotor.position.z;
    yaw += sign * rotor.moment / rotor.thrust;
    rates.push({
      type: "rate",
      unit: "rad/s",
      axis: { x: 0, y: sign, z: 0 },
      link: rotor.link,
      keys: [{ at: "start", rate }],
    });
  }
  if (x !== 0 || z !== 0 || yaw !== 0) return null;
  const rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(first.heading ?? 0);
  return {
    start,
    end,
    instants,
    rates,
    at(time: number): IAutoMovieMotionFrameSample {
      const dt = Math.max(start, Math.min(time, end)) - start;
      return {
        transform: {
          position: { ...origin, y: y(dt) },
          rotation: { ...rotation },
        },
        velocity: { x: 0, y: v + acceleration * dt, z: 0 },
        acceleration: { x: 0, y: acceleration, z: 0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
      };
    },
  };
}
