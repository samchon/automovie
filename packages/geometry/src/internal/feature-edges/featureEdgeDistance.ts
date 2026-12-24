import type { IAutoMovieFeatureEdgeDistance } from "@automovie/interface";

import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";
import { prepareFeatureEdge } from "./prepareFeatureEdge";
import { readFeatureEdgeDistance } from "./readFeatureEdgeDistance";

/**
 * Read the convex and concave feature distances at a triangle point.
 *
 * Supply the bind-pose point and original triangle ordinal from a measured
 * feature table. Each sign returns its nearest listed segment distance,
 * capped at the table's reach. Missing signs return reach. An unknown
 * triangle ordinal raises an error.
 */
export function featureEdgeDistance(
  props: IAutoMovieFeatureEdgeDistance.IProps,
): IAutoMovieFeatureEdgeDistance.IResult {
  return readFeatureEdgeDistance(
    props.edges.triangles[props.triangle],
    props.edges.reach,
    props.triangle,
    props.point,
    (index: number): IFeatureEdgeReader =>
      prepareFeatureEdge(props.edges.edges[index]!),
  );
}
