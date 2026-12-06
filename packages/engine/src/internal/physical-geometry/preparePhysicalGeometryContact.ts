import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";
import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

/** Bind the pair while reading both poses and the contact method at query time. */
export function preparePhysicalGeometryContact(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  a: IPreparedPhysicalGeometryShape,
  b: IPreparedPhysicalGeometryShape,
): (
  first: IAutoMovieRigidTransform,
  second: IAutoMovieRigidTransform,
  t: number,
  ...prediction: [number?]
) => IAutoMovieContactReceipt | null {
  const first = a.native;
  const second = b.native;
  if (first === undefined || second === undefined)
    return (poseA, poseB, t, ...prediction) =>
      geometry.contact(
        { ...a.collider, pose: poseA },
        { ...b.collider, pose: poseB },
        t,
        ...prediction,
      );
  return (poseA, poseB, t, ...prediction) => {
    const requested: IAutoMoviePreparePhysicalGeometry.IQueries["contact"] =
      geometry.contact;
    if (requested !== NativePhysicalGeometryQueries.contactMethod)
      return Reflect.apply(requested, geometry, [
        { ...a.collider, pose: poseA },
        { ...b.collider, pose: poseB },
        t,
        ...prediction,
      ]);
    const margin: number = prediction[0] === undefined ? 0 : prediction[0];
    admitPhysicalGeometryPrediction(margin);
    const boundsA: IAutoMoviePhysicalShapeBounds.IResult = first.bounds(poseA);
    const boundsB: IAutoMoviePhysicalShapeBounds.IResult = second.bounds(poseB);
    return readPhysicalGeometryContactReceipt(
      a.collider,
      b.collider,
      t,
      margin,
      boundsA,
      boundsB,
      () =>
        AutoMovieEnginePhysics.readShapePairContact(
          first,
          second,
          poseA,
          poseB,
          [boundsA, boundsB],
        ),
    );
  };
}
