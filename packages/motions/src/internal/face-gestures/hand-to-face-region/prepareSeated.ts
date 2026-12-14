import {
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISeat } from "./ISeat";
import type { Place } from "./Place";
import { ROUNDING } from "./ROUNDING";

/**
 * The normal a flat face rests on at the region: the region's own turned onto
 * the nearest supporting plane of its collider there
 * (`AutoMovieCorePhysics.preparePhysicalShapeSupportingNormal`). A plane rests
 * on the collider only where it leaves every shape of it behind; the region's
 * own normal is kept where none does, or the bone carries none.
 *
 * @param segment The collider segment of the region's bone.
 * @returns The normal at a place of the region on the segment's placed pose.
 */
export function prepareSeated(
  segment: IAutoMovieMotionHumanColliders.ISegment,
): ISeat {
  const supporting: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeSupportingNormal
  >[] = segment.shapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): ReturnType<
      typeof AutoMovieCorePhysics.preparePhysicalShapeSupportingNormal
    > => AutoMovieCorePhysics.preparePhysicalShapeSupportingNormal(shape),
  );
  const support: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeSupport
  >[] = segment.shapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSupport> =>
      AutoMovieCorePhysics.preparePhysicalShapeSupport(shape),
  );
  return (
    place: Place,
    pose: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let rested: IAutoMovieVector3 = normal;
    for (const toward of supporting) {
      const candidate: IAutoMovieVector3 = toward(pose, place.point, normal);
      if (
        (rested === normal ||
          AutoMovieCoreVector3.dot(candidate, normal) >
            AutoMovieCoreVector3.dot(rested, normal)) &&
        support.every(
          (
            other: ReturnType<
              typeof AutoMovieCorePhysics.preparePhysicalShapeSupport
            >,
          ): boolean =>
            AutoMovieCoreVector3.dot(
              AutoMovieCoreVector3.subtract(
                other(pose, candidate),
                place.point,
              ),
              candidate,
            ) <= ROUNDING,
        )
      )
        rested = candidate;
    }
    return rested;
  };
}
