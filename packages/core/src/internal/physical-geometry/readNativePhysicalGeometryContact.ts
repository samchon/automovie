import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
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
    AutoMovieCorePhysics.preparePhysicalShapeBounds(a.shape)(a.pose);
  const boundsB: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieCorePhysics.preparePhysicalShapeBounds(b.shape)(b.pose);
  return readPhysicalGeometryContactReceipt(
    a,
    b,
    t,
    prediction,
    boundsA,
    boundsB,
    () =>
      AutoMovieCorePhysics.prepareShapePairContact(a.shape, b.shape)(
        a.pose,
        b.pose,
      ),
  );
}
