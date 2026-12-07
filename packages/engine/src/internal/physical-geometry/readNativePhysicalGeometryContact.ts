import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

/** Read contact when both shapes are supplied at the query. */
export function readNativePhysicalGeometryContact(
  a: IAutoMoviePreparePhysicalGeometry.ICollider,
  b: IAutoMoviePreparePhysicalGeometry.ICollider,
  t: number,
  prediction: number = 0,
): IAutoMovieContactReceipt | null {
  admitPhysicalGeometryPrediction(prediction);
  const boundsA: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(a.shape)(a.pose);
  const boundsB: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(b.shape)(b.pose);
  return readPhysicalGeometryContactReceipt(
    a,
    b,
    t,
    prediction,
    boundsA,
    boundsB,
    () =>
      AutoMovieEnginePhysics.prepareShapePairContact(a.shape, b.shape)(
        a.pose,
        b.pose,
      ),
  );
}
