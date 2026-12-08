import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { VEHICLE_FORWARD } from "./VEHICLE_FORWARD";

/**
 * The root's closed-form derivatives on a level trajectory: velocity along the
 * travel, the yaw rate `v κ` about `+Y`, and the tangential gain plus the
 * centripetal `v² κ` toward the travel's left.
 */
export function readVehicleRideRate(
  state: IAutoMovieMotionTrajectory.IState,
): IAutoMovieMotionFrameSample | null {
  if (state.grade !== 0) return null;
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    state.placement.rotation,
    VEHICLE_FORWARD,
  );
  const sign: number = state.reverse ? -1 : 1;
  const travel: IAutoMovieVector3 = {
    x: sign * forward.x,
    y: 0,
    z: sign * forward.z,
  };
  const left: IAutoMovieVector3 = { x: travel.z, y: 0, z: -travel.x };
  const turn: number = state.speed * state.speed * state.curvature;
  return {
    transform: {
      position: state.placement.translation,
      rotation: state.placement.rotation,
    },
    velocity: {
      x: state.speed * travel.x,
      y: 0,
      z: state.speed * travel.z,
    },
    angularVelocity: { x: 0, y: state.speed * state.curvature, z: 0 },
    acceleration: {
      x: state.acceleration * travel.x + turn * left.x,
      y: 0,
      z: state.acceleration * travel.z + turn * left.z,
    },
  };
}
