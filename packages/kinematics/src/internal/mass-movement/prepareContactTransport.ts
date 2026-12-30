import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IContactMotion } from "./IContactMotion";
import type { IMovementSource } from "./IMovementSource";
import { placeRelationSide } from "./placeRelationSide";
import { preparePhasePlacing } from "./preparePhasePlacing";

/** Read the original frame at the requested limit, including a change of holder. */
export function prepareContactTransport(
  law: IContactMotion.ITransport,
  interval: IAutoMovieMotionInterval,
  source: IMovementSource = law,
): IContactMotion.Read {
  if (law.prepared) return law.prepared;
  const producer = "AutoMovieKinematicsContactReading.read";
  const placing = source.placingAt ?? preparePhasePlacing(producer, law.staging, law.pieces, true);
  const back = law.turns ? Q.inverse(law.from.rotation) : null;
  return (second, side) => {
    const placed = placeRelationSide(
      producer, source, law.frame, placing(interval, second, true, side).now, second, side,
    );
    if (!placed.success) return null;
    const { at, velocity } = placed.value;
    if (!velocity) return null;
    const rotation = back ? Q.multiply(at.rotation, back) : Q.identity();
    const angular = back ? V.scale(velocity.angular, 1 / Rotation.RAD2DEG) : { x: 0, y: 0, z: 0 };
    const arm = back ? Q.rotateVector(rotation, law.from.position) : law.from.position;
    return {
      at: { position: V.subtract(at.position, arm), rotation },
      linear: back ? V.subtract(velocity.linear, V.cross(angular, arm)) : velocity.linear,
      angular,
    };
  };
}
