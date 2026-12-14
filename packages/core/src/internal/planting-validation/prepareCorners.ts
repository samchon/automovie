import type {
  IAutoMoviePlantingPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICornersBounds } from "./ICornersBounds";

/**
 * Prepare the eight corners of one derived canopy, carried into world space by
 * one member's own transform; none without a canopy.
 *
 * The recipe's bounds are in the recipe's frame with the trunk's base at the
 * origin, so every corner is rotated by the member's unit quaternion, scaled
 * per axis, and translated. A rotated box therefore widens rather than being
 * silently re-fitted, exactly as a staged prop's clearance volume does.
 */
export function prepareCorners(
  bounds: ICornersBounds | null,
): (placement: IAutoMoviePlantingPlacement) => IAutoMovieVector3[] {
  const local: IAutoMovieVector3[] = [];
  if (bounds !== null)
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) local.push({ x, y, z });
  return (placement: IAutoMoviePlantingPlacement): IAutoMovieVector3[] => {
    const {
      x: qx,
      y: qy,
      z: qz,
      w: qw,
    }: typeof placement.rotation = placement.rotation;
    return local.map((corner: IAutoMovieVector3): IAutoMovieVector3 => {
      const sx: number = corner.x * placement.scale.x;
      const sy: number = corner.y * placement.scale.y;
      const sz: number = corner.z * placement.scale.z;
      // q * v * q⁻¹, written as the cross-product form so no matrix has to be
      // built for eight points.
      const tx: number = 2 * (qy * sz - qz * sy);
      const ty: number = 2 * (qz * sx - qx * sz);
      const tz: number = 2 * (qx * sy - qy * sx);
      return {
        x: placement.translation.x + sx + qw * tx + qy * tz - qz * ty,
        y: placement.translation.y + sy + qw * ty + qz * tx - qx * tz,
        z: placement.translation.z + sz + qw * tz + qx * ty - qy * tx,
      };
    });
  };
}
