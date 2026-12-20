import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Place the supporting wrist above the axis of a round handle. */
export function bearingHandle(
  handle: Frame,
  palm: Frame,
  grip: Frame,
  diameter: number,
  side: AutoMovieHumanSide,
): Frame {
  // Oppose the palm to the cylinder at one radius. The remaining
  // roll about local X is determined by the wrist's transverse offset.
  // Rotate its YZ projection to +Y, preserving the contact tangent.
  const surface: Frame = {
    position: { x: 0, y: diameter / 2, z: 0 },
    rotation: side === "right" ? { x: 0, y: 0, z: 1, w: 0 } : { x: 1, y: 0, z: 0, w: 0 },
  };
  const wrist: Frame = Rigid.prepareParent(palm)(surface);
  const { y, z } = wrist.position;
  const angle: number = Math.atan2(-z, y) / Q.DEG2RAD;
  const roll: Frame = {
    position: handle.position,
    rotation: Q.multiply(handle.rotation, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(angle)),
  };
  return Rigid.prepareCompose(roll)(Rigid.prepareCompose(wrist)(grip));
}
