import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";
import { preparePointSegmentLength } from "../segment-geometry/pointSegmentParameter/preparePointSegmentLength";
import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";

export function prepareFeatureEdge(
  edge: IAutoMovieMeasureFeatureEdges.IEdge,
): IFeatureEdgeReader {
  return {
    convex: edge.convex,
    distance: preparePointSegmentLength(
      { ...edge.a },
      { ...edge.b },
    ),
  };
}
