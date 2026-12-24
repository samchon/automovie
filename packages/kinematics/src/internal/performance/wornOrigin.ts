import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export function wornOrigin(offset: Frame, anchor: Frame): Frame {
  const { position, rotation } = offset;
  return {
    position: V.subtract(position, Q.rotateVector(rotation, anchor.position)),
    rotation,
  };
}
