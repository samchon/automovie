import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";

import { relativeTo } from "../frame-moving/relativeTo";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Rebase a rider's world pose and velocity into a moving carrier frame.
 *
 * Computes `L = B^-1 X`, local linear velocity `R_B^T (v - v_B - omega_B x (x - b))`,
 * and local angular velocity `R_B^T (omega - omega_B)` in radians per second.
 * Input angular velocities follow staging convention (degrees per second).
 */
export function rebaseRidingOffset(
  carrier: {
    readonly at: IAutoMovieRigidTransform;
    readonly velocity?: IAutoMovieStagingVelocity | null;
  },
  rider: {
    readonly at: IAutoMovieRigidTransform;
    readonly velocity?: IAutoMovieStagingVelocity | null;
  },
): {
  readonly localOffset: IAutoMovieRigidTransform;
  readonly localLinear: IAutoMovieVector3;
  readonly localAngularRad: IAutoMovieVector3;
} {
  const localOffset: IAutoMovieRigidTransform = relativeTo(carrier.at, rider.at);
  const invRot = AutoMovieGeometryQuaternion.inverse(carrier.at.rotation);
  const degToRad: number = AutoMovieGeometryMath.radians(1);
  const vCarrier: IAutoMovieVector3 = carrier.velocity?.linear ?? ZERO;
  const wCarrierRad: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    carrier.velocity?.angular ?? ZERO,
    degToRad,
  );
  const vRider: IAutoMovieVector3 = rider.velocity?.linear ?? ZERO;
  const wRiderRad: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    rider.velocity?.angular ?? ZERO,
    degToRad,
  );
  const lever: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    rider.at.position,
    carrier.at.position,
  );
  const carriedVel: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    wCarrierRad,
    lever,
  );
  const relWorldLinear: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.subtract(vRider, vCarrier),
    carriedVel,
  );
  const relWorldAngularRad: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    wRiderRad,
    wCarrierRad,
  );
  return {
    localOffset,
    localLinear: AutoMovieGeometryQuaternion.rotateVector(invRot, relWorldLinear),
    localAngularRad: AutoMovieGeometryQuaternion.rotateVector(
      invRot,
      relWorldAngularRad,
    ),
  };
}
