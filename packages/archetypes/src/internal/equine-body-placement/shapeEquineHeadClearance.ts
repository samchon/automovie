import type {
  IAutoMovieCapsuleShape,
  IAutoMovieCylinderShape,
  IAutoMovieModelPart,
} from "@automovie/interface";

/**
 * Read the capsule or cylinder that supplies an equine bar.
 * @param part The part, or undefined when the model lacks it.
 * @param id The part id, for the error.
 * @returns The bar shape.
 * @throws {RangeError} When the part is missing or not a capsule or cylinder.
 */
export function shapeEquineHeadClearance(
  part: IAutoMovieModelPart | undefined,
  id: string,
): IAutoMovieCapsuleShape | IAutoMovieCylinderShape {
  const geometry: IAutoMovieModelPart["geometry"] | undefined = part?.geometry;
  if (
    geometry?.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new RangeError(`The quadruped ${id} is not an actual rigid bar`);
  return geometry.shape;
}
