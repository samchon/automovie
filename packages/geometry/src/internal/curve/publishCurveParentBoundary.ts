import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";
import { assertCurveBoundary64 } from "./engineCurve/assertCurveBoundary64";
import { freezeCurveBoundary } from "./freezeCurveBoundary";

/** Publish a region's admitted boundary on its declared edge. */
export function publishCurveParentBoundary(
  edges: Map<string, IAutoMovieCurveBoundaryEdge64>,
  published: Map<string, AutoMovieGeometryCurveParentContext.IPublication>,
  revision: string,
  region: string,
  bone: string,
  boundary: IAutoMovieCurveBoundary64,
): AutoMovieGeometryCurveParentContext.IPublication {
  assertCurveBoundary64(boundary);
  const edge: IAutoMovieCurveBoundaryEdge64 | undefined = edges.get(
    boundary.id,
  );
  if (
    edge === undefined ||
    edge.ownerRegion !== region ||
    edge.ownerBone !== bone ||
    boundary.section.name !== boundary.id ||
    published.has(boundary.id)
  )
    throw new Error("Wrong or repeated anatomical boundary owner");
  const value: IAutoMovieCurveBoundary64 = freezeCurveBoundary(boundary);
  const operator: AutoMovieGeometryCurveParentContext.IPublication =
    Object.freeze({
      edge,
      contextRevision: revision,
      value,
    });
  published.set(boundary.id, operator);
  return operator;
}
