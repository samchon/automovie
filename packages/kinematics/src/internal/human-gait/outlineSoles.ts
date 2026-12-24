import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";

/** Outline the floor that soles bear on, seen from above, as one convex hull. */
export function outlineSoles(
  places: readonly IAutoMovieRigidTransform[],
  body: IGaitBody,
): IAutoMovieVector3[] {
  const x: number = body.soleBreadth / 2, z: number = body.soleLength / 2;
  return Math3.prepareConvexHull2D()(
    places.flatMap((place: IAutoMovieRigidTransform): IAutoMovieVector3[] =>
      [{ x, y: 0, z }, { x, y: 0, z: -z }, { x: -x, y: 0, z }, { x: -x, y: 0, z: -z }].map(
        Rigid.preparePoint(place),
      ),
    ),
  );
}
