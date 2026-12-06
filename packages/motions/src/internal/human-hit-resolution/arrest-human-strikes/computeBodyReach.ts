import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Conservative rotation-invariant sphere radius enclosing every collider of a
 * body from `posture.root` in any valid joint configuration.
 *
 * Uses the kinematic chain triangle inequality over rest bone lengths plus
 * each segment's local offset and maximum Euclidean shape radius (FCL
 * `ae86ecd`, `include/fcl/math/motion/tbv_motion_bound_visitor-inl.h:TBVMotionBoundVisitor::visit`,
 * BSD-3-Clause).
 */
export function computeBodyReach(body: IAutoMovieMotionHumanBody): number {
  const count: number = body.bones.length;
  const chain: Float64Array = new Float64Array(count).fill(-1);

  function chainLength(index: number): number {
    const known: number = chain[index]!;
    if (known >= 0) return known;
    const bone: IAutoMovieBone | undefined = body.bones[index];
    if (bone === undefined) {
      chain[index] = 0;
      return 0;
    }
    const own: number = AutoMovieEngineVector3.length(
      bone.restTransform.translation,
    );
    const parentLength: number =
      bone.parent === null
        ? 0
        : chainLength(AutoMovieEngineBoneIndex[bone.parent]);
    const total: number = own + parentLength;
    chain[index] = total;
    return total;
  }

  function shapeRadius(shape: IAutoMoviePhysicalShape): number {
    const shift: number = AutoMovieEngineVector3.length(shape.transform.position);
    switch (shape.kind) {
      case "sphere":
        return shift + shape.radius;
      case "capsule":
        return shift + shape.halfLength + shape.radius;
      case "box":
        return shift + AutoMovieEngineVector3.length(shape.halfExtents);
      case "hull": {
        let farthest: number = 0;
        for (const point of shape.points)
          farthest = Math.max(farthest, AutoMovieEngineVector3.length(point));
        return shift + farthest;
      }
    }
  }

  let reach: number = 0;
  for (const segment of body.colliders.segments) {
    const boneIndex: number =
      AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
    if (boneIndex === undefined) continue;
    const base: number =
      chainLength(boneIndex) + AutoMovieEngineVector3.length(segment.offset);
    for (const shape of segment.shapes)
      reach = Math.max(reach, base + shapeRadius(shape));
  }
  return reach * (1 + 4 * Number.EPSILON);
}
