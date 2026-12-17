import type { IAutoMoviePropBox } from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * The XZ rectangle of a model-local box.
 */
export function planFurnishingRect(
  bounds: IAutoMoviePropBox,
): IFurnishingRectRect {
  return {
    minX: bounds.min.x,
    maxX: bounds.max.x,
    minZ: bounds.min.z,
    maxZ: bounds.max.z,
  };
}
