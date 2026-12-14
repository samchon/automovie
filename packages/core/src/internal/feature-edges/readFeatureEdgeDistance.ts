import type {
  IAutoMovieFeatureEdgeDistance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";

export function readFeatureEdgeDistance(
  list: readonly number[] | undefined,
  reach: number,
  triangle: number,
  point: IAutoMovieVector3,
  edgeAt: (index: number) => IFeatureEdgeReader,
): IAutoMovieFeatureEdgeDistance.IResult {
  if (list === undefined)
    throw new Error(`feature edge triangle ${triangle} is not measured`);
  let convex: number = reach;
  let concave: number = reach;
  for (const index of list) {
    const edge: IFeatureEdgeReader = edgeAt(index);
    const distance: number = edge.distance(point);
    if (edge.convex) convex = Math.min(convex, distance);
    else concave = Math.min(concave, distance);
  }
  return { convex, concave };
}
