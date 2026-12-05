import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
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
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace<IShape[]>> =
    prepareHumanColliderPlacementPlace(
      body.colliders.segments,
      (segment: IAutoMovieMotionHumanColliders.ISegment): IShape[] =>
        segment.shapes.map(
          (
            shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number],
          ): IShape => ({
            nearest: AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
            ...prepareHumanColliderDistanceShape(shape),
          }),
        ),
    );
  return (bones: IAutoMovieResolvedBones) => {
    const placements: readonly IHumanColliderPlacementPlaced<IShape[]>[] =
      place(bones);
    const nearer: (INearer[] | undefined)[] = [];
    for (const { bone, pose, prepared: shapes } of placements) {
      const group: INearer[] = (nearer[AutoMovieEngineBoneIndex[bone]] ??= []);
      for (const { nearest } of shapes)
        group.push(
          (a: IAutoMovieVector3, b: IAutoMovieVector3) => nearest(pose, a, b),
        );
    }
    const distance = prepareHumanPlacedColliderDistance(
      placements,
      (distance: number, bone: AutoMovieHumanoidBone): IGroupDistance => ({
        distance,
        bone,
        group: nearer[AutoMovieEngineBoneIndex[bone]]!,
      }),
    );
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.INearestResult => {
      const found: IGroupDistance = distance(a, b, undefined, 0);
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

/**
 * A shape's nearest-point reader, prepared with its segment.
 */
type INearer = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeNearest.IResult;

type IShape = ReturnType<typeof prepareHumanColliderDistanceShape> & {
  nearest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>;
};

interface IGroupDistance extends IAutoMovieMotionHumanColliders.IDistance {
  group: readonly INearer[];
}
