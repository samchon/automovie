import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";

/**
 * Bind a published parent boundary to a child region's link.
 *
 * Throws for an unknown edge or a publication it does not match.
 */
export function bindCurveParentBoundary(
  edges: Map<string, IAutoMovieCurveBoundaryEdge64>,
  published: Map<string, AutoMovieGeometryCurveParentContext.IPublication>,
  revision: string,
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
    edge.ownerBone !== operator.edge.ownerBone ||
    edge.ownerRegion !== operator.edge.ownerRegion ||
    edge.id !== operator.edge.id ||
    operator.value.section.name !== edge.id ||
    operator.contextRevision !== revision ||
    published.get(edge.id) !== operator
  )
    throw new Error("Stale, forged or wrong parent boundary connection");
  return operator.value;
}
