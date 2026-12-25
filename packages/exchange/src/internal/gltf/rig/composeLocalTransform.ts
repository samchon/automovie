import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Compose imported TRS without decomposing shear or normalizing the source.
 * Both import paths compare the same rest components exactly. Keep Geometry's
 * grouped cross product when rotating a scaled offset.
 */
export function composeLocalTransform(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  const offset: IAutoMovieVector3 = {
    x: child.translation.x * parent.scale.x,
    y: child.translation.y * parent.scale.y,
    z: child.translation.z * parent.scale.z,
  };
  const rotated: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    parent.rotation,
    offset,
  );
  return {
    translation: AutoMovieGeometryVector3.add(parent.translation, rotated),
    rotation: AutoMovieGeometryQuaternion.multiply(
      parent.rotation,
      child.rotation,
    ),
    scale: {
      x: child.scale.x * parent.scale.x,
      y: child.scale.y * parent.scale.y,
      z: child.scale.z * parent.scale.z,
    },
  };
}
