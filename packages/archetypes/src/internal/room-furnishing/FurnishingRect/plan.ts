import type { IAutoMoviePropBox } from "@automovie/interface";

import type { IRect } from "./IRect";

/**
 * The XZ rectangle of a model-local box.
 */
export function plan(bounds: IAutoMoviePropBox): IRect {
  return {
    minX: bounds.min.x,
    maxX: bounds.max.x,
    minZ: bounds.min.z,
    maxZ: bounds.max.z,
  };
}
