import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";

/**
 * Bind a published parent boundary to a child region's link.
 *
 * Throws for a consumer other than the declared one or an operator this context
 * did not publish. The published operator already carries its admitted owner,
 * edge and field, so its identity covers all of them.
 */
export function bindCurveParentBoundary(
  edges: Map<string, IAutoMovieCurveBoundaryEdge64>,
  published: Map<string, AutoMovieGeometryCurveParentContext.IPublication>,
  region: string,
  bone: string,
  operator: AutoMovieGeometryCurveParentContext.IPublication,
): IAutoMovieCurveBoundary64 {
  const edge: IAutoMovieCurveBoundaryEdge64 | undefined = edges.get(
    operator.value.id,
  );
  if (
    edge === undefined ||
    edge.consumerRegion !== region ||
    edge.consumerBone !== bone ||
    published.get(edge.id) !== operator
  )
    throw new Error("Stale, forged or wrong parent boundary connection");
  return operator.value;
}
