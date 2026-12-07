import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

/**
 * A round part, a nostril, with its radius grown by a fraction.
 */
export function widenedEquineBreathing(
  part: IAutoMovieModelPart,
  fraction: number,
): IAutoMovieModelPart {
  if (part.geometry.type !== "primitive" || fraction === 0) return part;
  const shape: IAutoMoviePrimitiveShape = part.geometry.shape;
  if (
    shape.type === "capsule" ||
    shape.type === "cylinder" ||
    shape.type === "sphere"
  )
    return {
      ...part,
      geometry: {
        ...part.geometry,
        shape: { ...shape, radius: shape.radius * (1 + fraction) },
      },
    };
  return part;
}
