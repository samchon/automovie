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
    published.has(boundary.id)
  )
    throw new Error("Wrong or repeated parent boundary owner");
  const operator: AutoMovieGeometryCurveParentContext.IPublication =
    Object.freeze({ edge, value: freezeCurveBoundary(boundary) });
  published.set(boundary.id, operator);
  return operator;
}
