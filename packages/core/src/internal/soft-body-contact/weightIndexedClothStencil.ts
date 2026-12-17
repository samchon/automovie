import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IndexedClothStencil } from "./IndexedClothStencil";

/** The stencil-weighted sum of the points' offsets from the first. */
export function weightIndexedClothStencil(
  points: readonly Vector[],
  weights: IndexedClothStencil,
): Vector {
  let sum: Vector = { x: 0, y: 0, z: 0 };
  for (let i: number = 1; i < points.length; ++i)
    sum =
      addScaledVector3(sum, subtractVector3(points[i]!, points[0]!), weights[i]!);
  return sum;
}
