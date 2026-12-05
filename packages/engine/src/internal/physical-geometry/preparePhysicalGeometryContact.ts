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

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Pose = IAutoMovieRigidTransform;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;
type Contact = (
  first: Pose,
  second: Pose,
  t: number,
  ...prediction: [number?]
) => IAutoMovieContactReceipt | null;

/** Bind the pair while reading both poses and the contact method at query time. */
export function preparePhysicalGeometryContact(
  geometry: Queries,
  a: IPreparedPhysicalGeometryShape,
  b: IPreparedPhysicalGeometryShape,
): Contact {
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
    const requested: Queries["contact"] = geometry.contact;
    if (requested !== NativePhysicalGeometryQueries.contactMethod)
      return Reflect.apply(requested, geometry, [
        { ...a.collider, pose: poseA },
        { ...b.collider, pose: poseB },
        t,
        ...prediction,
      ]);
    const margin: number = prediction[0] === undefined ? 0 : prediction[0];
    admitPhysicalGeometryPrediction(margin);
    const boundsA: Bounds = first.bounds(poseA);
    const boundsB: Bounds = second.bounds(poseB);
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
