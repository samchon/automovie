import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";

/*
 * How deep two people's right hands enter each other, the rule the handshake
 * and handover cases measure interpenetration by: every right-hand phalanx
 * collider, the right palm's and the right forearm's of one person against
 * those of the other, whatever kind the profile gives them.
 */
export namespace HandOverlap {
  /*
   * The deepest overlap between two people's right-hand phalanx, palm and
   * forearm colliders, by the engine's shape pair distance.
   * Parameter a: One person.
   * Parameter b: The other person.
   * Returns: The reader of their posed bones, world frame, giving metres,
   * negative when overlapping; positive when apart.
   */
  export function prepareDeepest(
    a: IAutoMovieMotionHumanBody,
    b: IAutoMovieMotionHumanBody,
  ): (
    aBones: IAutoMovieResolvedBones,
    bBones: IAutoMovieResolvedBones,
  ) => number {
    const hands: IHands = prepareHands(a);
    const others: IHands = prepareHands(b);
    // The distance reader of every pair of shapes, by the places of their
    // segments in the two lists and of the shapes in the segments.
    const pairs: ((
      poseA: IAutoMovieRigidTransform,
      poseB: IAutoMovieRigidTransform,
    ) => number)[][][][] = hands.segments.map(
      (u: IAutoMovieMotionHumanColliders.ISegment) =>
        others.segments.map((v: IAutoMovieMotionHumanColliders.ISegment) =>
          u.shapes.map((shapeA: IAutoMoviePhysicalShape) =>
            v.shapes.map((shapeB: IAutoMoviePhysicalShape) =>
              AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                shapeA,
                shapeB,
              ),
            ),
          ),
        ),
    );
    return (
      aBones: IAutoMovieResolvedBones,
      bBones: IAutoMovieResolvedBones,
    ): number => {
      let least: number = Infinity;
      const placedB: IHumanColliderPlacementPlaced<number>[] =
        others.place(bBones);
      for (const u of hands.place(aBones))
        for (const v of placedB)
          for (let i: number = 0; i < u.shapes.length; i++)
            for (let j: number = 0; j < v.shapes.length; j++)
              least = Math.min(
                least,
                pairs[u.prepared]![v.prepared]![i]![j]!(u.pose, v.pose),
              );
      return least;
    };
  }
}

/*
 * A person's right-hand phalanx, palm and forearm collider segments, and the
 * reader that places them, each carrying its place in the list.
 */
interface IHands {
  segments: IAutoMovieMotionHumanColliders.ISegment[];
  place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<number>[];
}

/*
 * Prepare a person's right-hand phalanx, palm and forearm colliders.
 */
function prepareHands(body: IAutoMovieMotionHumanBody): IHands {
  const digit: RegExp = /^right(Thumb|Index|Middle|Ring|Little)/;
  const segments: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        digit.test(segment.bone) ||
        segment.bone === "rightHand" ||
        segment.bone === "rightLowerArm",
    );
  let next: number = 0;
  return {
    segments,
    place: prepareHumanColliderPlacementPlace(segments, (): number => next++),
  };
}
