import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPlacedPhysicalGeometryShape } from "./IPlacedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";
import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;

/**
 * Read contact in one evaluated scene snapshot. FCL ae86ecde
 * (CollisionObject::computeAABB, BSD) separates placed bounds from shape
 * geometry. Retain the raw box and bind convex geometry on its first use,
 * then share both across pairs. Keep the lighter round-pair path.
 */
export function readPlacedPhysicalGeometryContact(
  geometry: Pick<Queries, "contact">,
  a: IPlacedPhysicalGeometryShape,
  b: IPlacedPhysicalGeometryShape,
  t: number,
  prediction: number,
): IAutoMovieContactReceipt | null {
  if (
    !NativePhysicalGeometryQueries.stock(
      geometry,
      "contact",
      NativePhysicalGeometryQueries.contactMethod,
    )
  )
    return geometry.contact(a.collider, b.collider, t, prediction);
  admitPhysicalGeometryPrediction(prediction);
  function witness(): IAutoMoviePhysicalShapePairContact {
    const first: Collider = a.collider;
    const second: Collider = b.collider;
    if (
      (first.shape.kind === "sphere" || first.shape.kind === "capsule") &&
      (second.shape.kind === "sphere" || second.shape.kind === "capsule")
    )
      return AutoMovieEnginePhysics.prepareShapePairContact(
        first.shape,
        second.shape,
      )(first.pose, second.pose);
    return AutoMovieEnginePhysics.readShapePairContact(
      (a.native ??= AutoMovieEnginePhysics.prepareShapeContact(first.shape)),
      (b.native ??= AutoMovieEnginePhysics.prepareShapeContact(second.shape)),
      first.pose,
      second.pose,
      [a.bounds, b.bounds],
    );
  }
  return readPhysicalGeometryContactReceipt(
    a.collider,
    b.collider,
    t,
    prediction,
    a.bounds,
    b.bounds,
    witness,
  );
}
