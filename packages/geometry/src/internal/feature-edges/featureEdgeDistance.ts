import type { IAutoMovieFeatureEdgeDistance } from "@automovie/interface";

import type { IFeatureEdgeReader } from "./IFeatureEdgeReader";
import { prepareFeatureEdge } from "./prepareFeatureEdge";
import { readFeatureEdgeDistance } from "./readFeatureEdgeDistance";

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
