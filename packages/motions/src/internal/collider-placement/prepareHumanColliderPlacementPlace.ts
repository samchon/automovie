import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";

/*
 * One ordered numerical placement serves both full and fixed-demand readers.
 * Parameter segments: The neutral segments, in their order.
 * Returns: The reader of the placed segments from posed bones, a segment whose
 * bone is absent left out.
 */
export function prepareHumanColliderPlacementPlace<Prepared = undefined>(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  prepare?: (
    segment: IAutoMovieMotionHumanColliders.ISegment,
    place: number,
  ) => Prepared,
): (
  bones: IAutoMovieResolvedBones,
) => IHumanColliderPlacementPlaced<Prepared>[] {
  const indexed: readonly IIndexed<Prepared>[] = segments.map(
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
      place: number,
    ): IIndexed<Prepared> => ({
      segment,
      index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
      prepared: prepare?.(segment, place) as Prepared,
    }),
  );
  return (
    bones: IAutoMovieResolvedBones,
  ): IHumanColliderPlacementPlaced<Prepared>[] => {
    const out: IHumanColliderPlacementPlaced<Prepared>[] = [];
    for (const { segment, index, prepared } of indexed) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed === undefined) continue;

      // The rotated offset is fresh; keep the original origin-plus-offset order.
      const bone: AutoMovieHumanoidBone = posed.bone;
      const origin: IAutoMovieVector3 = posed.worldPosition;
      const position: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          posed.worldRotation,
          segment.offset,
        );
      position.x = origin.x + position.x;
      position.y = origin.y + position.y;
      position.z = origin.z + position.z;

      out.push({
        bone,
        pose: {
          position,
          rotation: AutoMovieEngineQuaternion.multiply(
            posed.worldRotation,
            segment.rotation,
          ),
        },
        shapes: segment.shapes,
        prepared,
      });
    }
    return out;
  };
}

/*
 * A neutral segment and its bone's place in the posed list.
 */
interface IIndexed<Prepared> {
  segment: IAutoMovieMotionHumanColliders.ISegment;
  index: number;
  prepared: Prepared;
}
