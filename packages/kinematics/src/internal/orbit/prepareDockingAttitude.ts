import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryUnitStepOperations as Step,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";


import type { IDockingAttitude } from "./IDockingAttitude";
import { zero } from "./zero";

/** Prepare a rest-to-rest cubic along the shortest quaternion arc. */
export function prepareDockingAttitude(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  inverse: number,
): (t: number) => IDockingAttitude {
  const first: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.copy(from);
  const turn: IAutoMovieVector3 = Rotation.rotationVectorLog(
    AutoMovieGeometryQuaternion.multiply(
      to,
      AutoMovieGeometryQuaternion.inverse(first),
    ),
  );
  const angle: number = AutoMovieGeometryVector3.length(turn);
  if (angle === 0)
    return (): IDockingAttitude => ({
      rotation: AutoMovieGeometryQuaternion.copy(first),
      angularVelocity: zero(),
    });
  const angleDegrees: number = angle / AutoMovieGeometryQuaternion.DEG2RAD;
  const rate: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    turn,
    6 * inverse,
  );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.prepareAxisAngle(turn);
  return (t: number): IDockingAttitude => {
    const u: number = t * inverse;
    return {
      rotation: AutoMovieGeometryQuaternion.multiply(
        rotate(angleDegrees * Step.smoothstep(u)),
        first,
      ),
      angularVelocity: AutoMovieGeometryVector3.scale(rate, u * (1 - u)),
    };
  };
}
