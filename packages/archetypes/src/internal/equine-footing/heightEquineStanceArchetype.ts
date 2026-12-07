import type { IAutoMovieModelPart } from "@automovie/interface";

/**
 * A bar part's length.
 * @param part The bar.
 * @returns Its capsule or cylinder height, metres.
 * @throws {Error} For a part that is not a capsule or cylinder primitive.
 */
export function heightEquineStanceArchetype(part: IAutoMovieModelPart): number {
  if (
    part.geometry.type === "primitive" &&
    (part.geometry.shape.type === "capsule" ||
      part.geometry.shape.type === "cylinder")
  )
    return part.geometry.shape.height;
  throw new Error(`equine part ${part.id} is not a capsule or cylinder bar`);
}
