import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import { partSpans } from "./partSpans";

/** The box about parts at rest, for which each vertex is read once. */
export function restExtent(
  parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
): IAutoMovieModelProducts.IExtent {
  if (!parts.length) throw new RangeError("No model parts carry a rest extent");
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const part of parts) {
    const [x, y, z] = partSpans(
      part.geometry,
      part.transform ?? identity(),
      AXES,
    ) as [[number, number], [number, number], [number, number]];
    min.x = Math.min(min.x, x[0]);
    max.x = Math.max(max.x, x[1]);
    min.y = Math.min(min.y, y[0]);
    max.y = Math.max(max.y, y[1]);
    min.z = Math.min(min.z, z[0]);
    max.z = Math.max(max.z, z[1]);
  }
  return { min, max };
}

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
