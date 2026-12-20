import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A sphere's six original centre-plus/minus-radius expressions need no
 * orientation.
 */
export function prepareSphereBounds(
  radius: number,
): (center: IAutoMovieVector3) => IAutoMoviePhysicalShapeBounds.IResult {
  return (center) => ({
    min: { x: center.x - radius, y: center.y - radius, z: center.z - radius },
    max: { x: center.x + radius, y: center.y + radius, z: center.z + radius },
  });
}
