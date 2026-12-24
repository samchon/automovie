import type {
  IAutoMovieFeatureEdgeDistance,
  IAutoMovieMeasureFeatureEdges,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";
import { prepareFeatureEdge } from "./prepareFeatureEdge";
import { readFeatureEdgeDistance } from "./readFeatureEdgeDistance";

/** Prepare the shared segment readers of a measured feature-edge table. */
export function prepareFeatureEdgeDistance(
  measured: IAutoMovieMeasureFeatureEdges.IResult,
): (
  triangle: number,
  point: IAutoMovieVector3,
) => IAutoMovieFeatureEdgeDistance.IResult {
  const edges: IFeatureEdgeReader[] = measured.edges.map(prepareFeatureEdge);
  const triangles: number[][] = measured.triangles.map(
    (list: number[]): number[] => list.slice(),
  );
  const { reach }: IAutoMovieMeasureFeatureEdges.IResult = measured;
  const edgeAt = (index: number): IFeatureEdgeReader => edges[index]!;
  return (
    triangle: number,
    point: IAutoMovieVector3,
  ): IAutoMovieFeatureEdgeDistance.IResult =>
    readFeatureEdgeDistance(
      triangles[triangle],
      reach,
      triangle,
      point,
      edgeAt,
    );
}
