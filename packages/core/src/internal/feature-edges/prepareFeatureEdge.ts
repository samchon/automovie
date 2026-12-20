import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";
import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";

import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";

const preparePointSegmentLength = AutoMovieGeometrySegmentGeometryOperations.preparePointSegmentLength;

export function prepareFeatureEdge(
  edge: IAutoMovieMeasureFeatureEdges.IEdge,
): IFeatureEdgeReader {
  return {
    convex: edge.convex,
    distance: preparePointSegmentLength({ ...edge.a }, { ...edge.b }),
  };
}
