import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PRIMITIVE_RADIAL_SEGMENTS } from "./PRIMITIVE_RADIAL_SEGMENTS";

/**
 * The corners a cylinder or cone is drawn with: the rim at `+Y`, then the other
 * rim or the cone's tip.
 *
 * Follows `CreatePointsAtFrustumExtents` of O3DE `91a8255`
 * (`Gems/PhysX/Core/Code/Source/Utils.cpp`), whose default of 16 in
 * `EditorShapeColliderComponent.h` is also the count Core draws.
 */
export function radialPrimitiveCorners(
  shape: Extract<IAutoMoviePrimitiveShape, { type: "cylinder" | "cone" }>,
): IAutoMovieVector3[] {
  const half: number = shape.height / 2;
  function rim(y: number): IAutoMovieVector3[] {
    return Array.from(
      { length: PRIMITIVE_RADIAL_SEGMENTS },
      (_: unknown, k: number): IAutoMovieVector3 => {
        const angle: number = (2 * Math.PI * k) / PRIMITIVE_RADIAL_SEGMENTS;
        return {
          x: shape.radius * Math.cos(angle),
          y,
          z: shape.radius * Math.sin(angle),
        };
      },
    );
  }
  return [
    ...rim(half),
    ...(shape.type === "cone" ? [{ x: 0, y: -half, z: 0 }] : rim(-half)),
  ];
}
