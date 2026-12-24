import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Frame `b` of a relation in its frame `a`, from an end that is seen from its ground.
 *
 * @param faces Whether two surfaces meet, so that `b` is read after half a turn about its `+X`.
 * @param first Whether the end is frame `a`.
 */
export function relateContact(
  tip: IAutoMovieRigidTransform,
  faces: boolean,
  first: boolean,
): IAutoMovieRigidTransform {
  const { position, rotation } = first
    ? AutoMovieGeometryRigidTransform.inverse(tip)
    : tip;
  return {
    position,
    rotation: faces
      ? AutoMovieGeometryQuaternion.multiply(rotation, {
          x: 1,
          y: 0,
          z: 0,
          w: 0,
        })
      : rotation,
  };
}
