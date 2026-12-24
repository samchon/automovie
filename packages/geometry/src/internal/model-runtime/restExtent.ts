import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import { partSpan } from "./partSpan";

export function restExtent(
  parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
): IAutoMovieModelProducts.IExtent {
  if (!parts.length) throw new RangeError("No model parts carry a rest extent");
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const part of parts)
    for (const key of ["x", "y", "z"] as const) {
      const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      axis[key] = 1;
      const [lo, hi] = partSpan(
        part.geometry,
        part.transform ?? identity(),
        axis,
      );
      min[key] = Math.min(min[key], lo);
      max[key] = Math.max(max[key], hi);
    }
  return { min, max };
}
