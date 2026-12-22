import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ICutCarry } from "./ICutCarry";

/** A root with how it moves. The velocity is null where nobody knows it. */
interface IMovingRoot<Velocity extends Vector | null> {
  readonly frame: Frame;
  readonly velocity: Velocity;
  readonly angularVelocity: Vector;
}

/** Lay what a cut still carries over a moving root. */
export function layCutRoot<Velocity extends Vector | null>(
  { frame, velocity, angularVelocity }: IMovingRoot<Velocity>,
  { place, turn }: NonNullable<ICutCarry["root"]>,
): IMovingRoot<Velocity | Vector> {
  const rotation = Q.fromAxisAngleVector(turn.value);
  return {
    frame: {
      position: V.add(frame.position, place.value),
      rotation: Q.normalize(Q.multiply(rotation, frame.rotation)),
    },
    velocity: velocity && V.add(velocity, place.rate),
    angularVelocity: V.add(spinOf(turn), Q.rotateVector(rotation, angularVelocity)),
  };
}

/** The angular velocity of a changing rotation vector, by the left Jacobian of the rotation group. */
function spinOf({ value, rate }: ICutCarry.IVector): Vector {
  const angle: number = V.length(value);
  if (angle === 0) return rate;
  const half: number = Math.sin(angle / 2) / angle;
  const across: Vector = V.cross(value, rate);
  return V.add(V.add(rate, V.scale(across, 2 * half * half)),
    V.scale(V.cross(value, across), (angle - Math.sin(angle)) / (angle * angle * angle)));
}
