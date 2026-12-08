import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { HEAD } from "./HEAD";
import { above } from "./above";

/**
 * How far the head's crown lies below an edge's plane, metres: the plane's
 * height along the edge's up less the highest point of the head's colliders.
 */
export function prepareClearance(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (edge: IAutoMovieRigidTransform) => number {
  type Span = ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>;
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<readonly Span[]>[] =
    prepareHumanCollidersPlaced(
      body,
      HEAD,
      (segment: IAutoMovieMotionHumanColliders.ISegment): readonly Span[] =>
        segment.shapes.map((shape: IAutoMoviePhysicalShape): Span =>
          AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape),
        ),
    );
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HEAD);
  return (posture: IAutoMovieMotionHumanPosture) => {
    const parts: IHumanColliderPlacementPlaced<readonly Span[]>[] = place(
      trunk(posture, posture.joints),
    );
    return (edge: IAutoMovieRigidTransform): number => {
      const up: IAutoMovieVector3 = above(edge);
      let crown: number = -Infinity;
      for (const part of parts)
        for (const span of part.prepared)
          crown = Math.max(crown, span(part.pose, up)[1]);
      return AutoMovieEngineVector3.dot(edge.position, up) - crown;
    };
  };
}
