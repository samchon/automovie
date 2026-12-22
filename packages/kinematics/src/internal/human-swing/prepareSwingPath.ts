import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsApparatusOperations as Apparatus } from "@automovie/physics";

import { poseCurve } from "../human-action/poseCurve";
import type { ISwingClock } from "./ISwingClock";

/** A swinging body at one second. */
interface ISwung {
  readonly root: Frame;
  /** World velocity of the root and of the mass centre, metres a second. */
  readonly velocity: Vector;
  readonly centre: Vector;
  /** World angular velocity, radians a second. */
  readonly spin: Vector;
}

/**
 * Carry the root of a swinging body about its axis.
 *
 * @param opens The second at which the action opens.
 * @param frees The second at which the weight takes over, at or after `opens`.
 */
export function prepareSwingPath(clock: ISwingClock, opens: number, frees: number): (second: number, left: boolean) => ISwung {
  const { entry, pivot, axis, bearing, rate, centre, length, free } = clock;
  const pendulum = Apparatus.preparePendulum({ length, ...free })!;
  // The hands bring the body from its entered speed to rest at the turning point.
  const draw = frees > opens ? poseCurve([
    { second: opens, value: bearing, velocity: rate },
    { second: frees, value: free.angle, velocity: free.rate },
  ]) : undefined;
  const arm: Vector = V.subtract(entry.position, pivot);
  return (second, left) => {
    let swung: { readonly angle: number; readonly rate: number };
    if (draw && (second < frees || (second === frees && left))) {
      const held = draw.at(second, left);
      swung = { angle: held.value, rate: held.rate };
    } else swung = pendulum.at(second - frees);
    const turn: Rotation = Q.fromAxisAngleVector(V.scale(axis, swung.angle - bearing));
    const rotation: Rotation = Q.multiply(turn, entry.rotation);
    const offset: Vector = Q.rotateVector(turn, arm);
    const spin: Vector = V.scale(axis, swung.rate);
    return {
      root: { position: V.add(pivot, offset), rotation }, spin, velocity: V.cross(spin, offset),
      centre: V.cross(spin, V.add(offset, Q.rotateVector(rotation, centre))),
    };
  };
}
