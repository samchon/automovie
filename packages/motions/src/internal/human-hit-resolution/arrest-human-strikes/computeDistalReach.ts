import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Conservative rotation-invariant distal reach from each bone's origin to any
 * collider point attached to that bone or any of its descendants (FCL
 * `ae86ecde78`, `tbv_motion_bound_visitor-inl.h`, BSD-3-Clause).
 */
export function computeDistalReach(
  body: IAutoMovieMotionHumanBody,
): Float64Array {
  const distal: Float64Array = new Float64Array(body.bones.length);

  function shapeRadius(shape: IAutoMoviePhysicalShape): number {
    const shift: number = AutoMovieCoreVector3.length(
      shape.transform.position,
    );
    switch (shape.kind) {
      case "sphere":
        return shift + shape.radius;
      case "capsule":
        return shift + shape.halfLength + shape.radius;
      case "box":
        return shift + AutoMovieCoreVector3.length(shape.halfExtents);
      case "hull": {
        let farthest: number = 0;
        for (const point of shape.points)
          farthest = Math.max(farthest, AutoMovieCoreVector3.length(point));
        return shift + farthest;
      }
    }
  }

  for (const segment of body.colliders.segments) {
    const boneIndex: number =
      AutoMovieCoreBoneIndex[segment.bone as AutoMovieHumanoidBone];
    if (boneIndex === undefined) continue;
    let localReach: number = AutoMovieCoreVector3.length(segment.offset);
    let maxShape: number = 0;
    for (const shape of segment.shapes)
      maxShape = Math.max(maxShape, shapeRadius(shape));
    localReach += maxShape;
    let cursor: number = boneIndex;
    let dist: number = localReach;
    while (cursor >= 0 && cursor < body.bones.length) {
      if (dist > distal[cursor]!) distal[cursor] = dist;
      const bone: IAutoMovieBone | undefined = body.bones[cursor];
      if (bone === undefined || bone.parent === null) break;
      dist += AutoMovieCoreVector3.length(bone.rest.translation);
      cursor = AutoMovieCoreBoneIndex[bone.parent];
    }
  }
  const margin: number = 1 + 4 * Number.EPSILON;
  for (let i: number = 0; i < distal.length; ++i) distal[i] = distal[i]! * margin;
  return distal;
}
