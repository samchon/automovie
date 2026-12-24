import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Place the supporting wrist above the axis of a round handle. */
export function bearingHandle(
  handle: Frame,
  palm: Frame,
  grip: Frame,
  diameter: number,
  along: number = 0,
): { wrist: Frame; socket: Frame } {
  // A half turn about X+Z reverses the palm normal and aligns the
  // fingers with the handle, leaving the thumb beside the cylinder.
  const surface: Frame = Rigid.prepareCompose(handle)({
    position: { x: along, y: diameter / 2, z: 0 },
    rotation: {
      x: Math.SQRT1_2,
      y: 0,
      z: along < 0 ? -Math.SQRT1_2 : Math.SQRT1_2,
      w: 0,
    },
  });
  const wrist: Frame = Rigid.prepareParent(palm)(surface);
  return { wrist, socket: Rigid.prepareCompose(wrist)(grip) };
}
