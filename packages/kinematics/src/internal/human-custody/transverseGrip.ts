import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { transverseWrap } from "./transverseWrap";

/** The palm opposes the cylinder normal. Grip Z follows either direction of the shaft. */
export function transverseGrip(
  handle: Frame,
  diameter: number,
  sign: number,
  degrees: number,
): Frame {
  const spin = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees);
  const wrap = transverseWrap(sign);
  return Rigid.prepareCompose(handle)({
    position: Q.rotateVector(spin, { x: 0, y: diameter / 2, z: 0 }),
    rotation: Q.multiply(spin, wrap),
  });
}
