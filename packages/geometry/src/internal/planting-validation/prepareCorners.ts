import type {
  IAutoMoviePlantingPlacement,
  IAutoMovieSoftBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Prepare the eight corners of one derived canopy, carried into world space by
 * one member's own transform; none without a canopy.
 *
 * The recipe's bounds are in the recipe's frame with the trunk's base at the
 * origin, so every corner is scaled per axis, rotated by the member's unit
 * quaternion and translated. A rotated box therefore widens rather than being
 * silently re-fitted, exactly as a staged prop's clearance volume does.
 */
export function prepareCorners(
  bounds: IAutoMovieSoftBounds | null,
): (placement: IAutoMoviePlantingPlacement) => IAutoMovieVector3[] {
  const local: IAutoMovieVector3[] = [];
  if (bounds !== null)
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) local.push({ x, y, z });
  return ({ translation, rotation, scale }: IAutoMoviePlantingPlacement): IAutoMovieVector3[] =>
    local.map(({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => {
      const offset: IAutoMovieVector3 = rotateVector(rotation, {
        x: x * scale.x,
        y: y * scale.y,
        z: z * scale.z,
      });
      return {
        x: translation.x + offset.x,
        y: translation.y + offset.y,
        z: translation.z + offset.z,
      };
    });
}
