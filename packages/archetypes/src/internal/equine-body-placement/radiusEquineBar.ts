import type { IAutoMovieModelPart } from "@automovie/interface";

/**
 * A bar part's radius: a capsule's or a cylinder's, else 0.
 */
export function radiusEquineBar(part: IAutoMovieModelPart): number {
  return part.geometry.type === "primitive" &&
    (part.geometry.shape.type === "capsule" ||
      part.geometry.shape.type === "cylinder")
    ? part.geometry.shape.radius
    : 0;
}
