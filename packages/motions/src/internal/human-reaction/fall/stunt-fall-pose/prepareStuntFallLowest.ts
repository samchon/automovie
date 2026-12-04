import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  prepareHumanColliderPlacementPlace,
} from "../../../../posture/internal/prepareHumanColliderPlacementPlace";
import { prepareAtOrigin } from "./prepareAtOrigin";

/**
 * Prepare how far a posture's lowest bone lies above its root, so the posture
 * can rest that bone on a surface.
 * Parameter body: The canonical motion body.
 * Returns: The reader of the lowest point of the body's colliders above the
 * root, metres (negative below it): the body's surface, as the floor audit
 * reads it, by the posture, its root anywhere.
 */
export function prepareStuntFallLowest(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const frames: ReturnType<typeof prepareAtOrigin> = prepareAtOrigin(body);
  const low: ReturnType<typeof prepareSurfaceLow> = prepareSurfaceLow(body);
  return (posture: IAutoMovieMotionHumanPosture): number =>
    low(frames(posture));
}

/*
 * The lowest point of a resolved body's colliders, world metres: the floor
 * audit's reading of its surface.
 */
function prepareSurfaceLow(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  const placement: ReturnType<
    typeof prepareHumanColliderPlacementPlace<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>[]
    >
  > = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>[] =>
      segment.shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =>
          AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
      ),
  );
  return (bones: IAutoMovieResolvedBones): number => {
    let least: number = Infinity;
    for (const { pose, prepared } of placement(bones))
      for (const bounds of prepared)
        least = Math.min(least, bounds(pose).min.y);
    return least;
  };
}
