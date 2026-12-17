import { AutoMovieCoreBoneIndex, AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanColliderGroupDistance } from "./IHumanColliderGroupDistance";
import type { IHumanColliderNearer } from "./IHumanColliderNearer";
import type { IHumanColliderNearestShape } from "./IHumanColliderNearestShape";
import { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";
import { prepareHumanPlacedColliderDistance } from "./prepareHumanPlacedColliderDistance";

/**
 * Where a segment comes nearest a posed body: the signed distance and the
 * bone of `distanceToSegment`, with the point of that bone's colliders
 * nearest the segment and their outward normal there, read by the engine's
 * one proximity owner (`physicalShapeNearest`). A flight's contact reads
 * where it struck and which way the surface faced.
 * Parameter body: The body.
 * Returns: The stage of its posed bones, world frame, giving the reader of the
 * distance, the bone, the surface point and its outward normal from the
 * segment's ends, world metres.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function prepareHumanCollidersNearest(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.INearestResult {
  // Each shape's nearest-point reader is prepared once with its segment.
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace<IHumanColliderNearestShape[]>> =
    prepareHumanColliderPlacementPlace(
      body.colliders.segments,
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
      ): IHumanColliderNearestShape[] =>
        segment.shapes.map(
          (
            shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number],
          ): IHumanColliderNearestShape => ({
            nearest: AutoMovieCorePhysics.preparePhysicalShapeNearest(shape),
            ...prepareHumanColliderDistanceShape(shape),
          }),
        ),
    );
  return (bones: IAutoMovieResolvedBones) => {
    const placements: readonly IHumanColliderPlacementPlaced<IHumanColliderNearestShape[]>[] =
      place(bones);
    const nearer: (IHumanColliderNearer[] | undefined)[] = [];
    for (const { bone, pose, prepared: shapes } of placements) {
      const group: IHumanColliderNearer[] = (nearer[AutoMovieCoreBoneIndex[bone]] ??=
        []);
      for (const { nearest } of shapes)
        group.push(
          (a: IAutoMovieVector3, b: IAutoMovieVector3) => nearest(pose, a, b),
        );
    }
    const distance = prepareHumanPlacedColliderDistance(
      placements,
      (
        distance: number,
        bone: AutoMovieHumanoidBone,
      ): IHumanColliderGroupDistance => ({
        distance,
        bone,
        group: nearer[AutoMovieCoreBoneIndex[bone]]!,
      }),
    );
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.INearestResult => {
      const found: IHumanColliderGroupDistance = distance(a, b, undefined, 0);
      let best: IAutoMoviePhysicalShapeNearest.IResult | undefined;
      for (const read of found.group) {
        const near: IAutoMoviePhysicalShapeNearest.IResult = read(a, b);
        if (best === undefined || near.distance < best.distance) best = near;
      }
      return {
        distance: found.distance,
        bone: found.bone,
        point: best!.point,
        normal: best!.normal,
      };
    };
  };
}
