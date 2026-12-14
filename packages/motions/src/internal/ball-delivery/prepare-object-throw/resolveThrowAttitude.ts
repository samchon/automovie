import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Resolve an authored flight attitude (`velocity`, `fixed`, `spin` or lever
 * whole half-`turns`) into a concrete `IAutoMovieProjectile.IAttitude`.
 */
export function resolveThrowAttitude(
  attitude: IAutoMovieMotionHumanThrowObjectParams["attitude"],
  shoulder: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  releaseRotation: IAutoMovieQuaternion,
  velocity: IAutoMovieVector3,
  target: IAutoMovieVector3,
  filmTime?: number,
): IAutoMovieResult<
  IAutoMovieProjectile.IAttitude | undefined,
  IAutoMovieMotionError,
  null
> {
  if (attitude === undefined) return { success: true, value: undefined };
  if (attitude.kind === "velocity" || attitude.kind === "fixed")
    return { success: true, value: attitude };
  if (attitude.kind === "spin") {
    const axisLength: number = AutoMovieEngineVector3.length(attitude.axis);
    if (
      !Number.isFinite(axisLength) ||
      axisLength <= 1e-6 ||
      !Number.isFinite(attitude.rate)
    )
      return refuseHumanMotion(
        {
          kind: "parameter",
          axis: "attitude",
          value: attitude,
          reason:
            "a spinning flight attitude needs a non-zero finite axis and a finite spin rate",
          fix: "supply a non-zero body-local spin axis and a finite rate in degrees per second",
        },
        filmTime,
        origin,
      );
    return {
      success: true,
      value: {
        kind: "spin",
        axis: AutoMovieEngineVector3.scale(attitude.axis, 1 / axisLength),
        rate: attitude.rate,
        ...(attitude.rotation === undefined
          ? {}
          : { rotation: attitude.rotation }),
      },
    };
  }
  // `kind: "turns"`: round the rigid lever's angular velocity w = (r x v)/|r|^2
  // to the nearest whole number of half turns (>= 1) over the ballistic flight
  // from origin to target.
  const horizontalDistance: number = Math.hypot(
    target.x - origin.x,
    target.z - origin.z,
  );
  const horizontalSpeed: number = Math.hypot(velocity.x, velocity.z);
  const g: number = AutoMovieEngineGravity.STANDARD;
  let flightTime: number;
  if (horizontalSpeed > 1e-6 && horizontalDistance > 1e-6) {
    flightTime = horizontalDistance / horizontalSpeed;
  } else {
    const drop: number = Math.max(0, origin.y - target.y);
    const disc: number = Math.max(0, velocity.y * velocity.y + 2 * g * drop);
    flightTime = Math.max(0.1, (velocity.y + Math.sqrt(disc)) / g);
  }
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    origin,
    shoulder,
  );
  const leverSq: number = AutoMovieEngineVector3.dot(lever, lever);
  const leverOmega: IAutoMovieVector3 =
    leverSq > 1e-8
      ? AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(lever, velocity),
          1 / leverSq,
        )
      : AutoMovieEngineVector3.cross(velocity, UP);
  const omegaSpeed: number = AutoMovieEngineVector3.length(leverOmega);
  const worldAxisRaw: IAutoMovieVector3 =
    omegaSpeed > 1e-6
      ? AutoMovieEngineVector3.scale(leverOmega, 1 / omegaSpeed)
      : AutoMovieEngineVector3.cross(velocity, UP);
  const worldAxisLength: number = AutoMovieEngineVector3.length(worldAxisRaw);
  const worldAxis: IAutoMovieVector3 =
    worldAxisLength > 1e-6
      ? AutoMovieEngineVector3.scale(worldAxisRaw, 1 / worldAxisLength)
      : { x: 1, y: 0, z: 0 };
  const halfTurns: number = Math.max(
    1,
    Math.round((omegaSpeed * flightTime) / Math.PI),
  );
  const rate: number = (halfTurns * 180) / flightTime;
  const localAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(releaseRotation),
    worldAxis,
  );
  return {
    success: true,
    value: {
      kind: "spin",
      axis: localAxis,
      rate,
    },
  };
}
