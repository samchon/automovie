import type {
  IAutoMovieCapsuleShape,
  IAutoMovieCylinderShape,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IEquineHeadClearanceBar } from "./IEquineHeadClearanceBar";
import { shapeEquineHeadClearance } from "./shapeEquineHeadClearance";

/**
 * Resolve a bar's part slot and local half axis once.
 * @param parts The rest model's parts.
 * @param id The bar's part id.
 * @returns The bar's slot and dimensions.
 */
export function prepareBarEquineHeadClearance(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IEquineHeadClearanceBar {
  const index: number = parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === id,
  );
  const shape: IAutoMovieCapsuleShape | IAutoMovieCylinderShape =
    shapeEquineHeadClearance(parts[index], id);
  return {
    id,
    index,
    height: shape.height,
    half: { x: 0, y: shape.height / 2, z: 0 },
    radius: shape.radius,
  };
}
