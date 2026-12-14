import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPreparedHumanColliderSegmentMinimum as IPreparedSegment,
} from "./IPreparedHumanColliderSegmentMinimum";

/** Bind the scalar shape bounds of one segment in their original order. */
function prepareSegmentMinimum(
  segment: IAutoMovieMotionHumanColliders.ISegment,
): IPreparedSegment["minimum"] {
  const lows = segment.shapes.map((shape) =>
    AutoMovieCorePhysics.preparePhysicalShapeBoundsLowestFromParent(shape),
  );
  const first = lows[0];
  if (first === undefined) return () => Infinity;
  return (posed): number => {
    const origin: IAutoMovieVector3 = posed.worldPosition;
    const offset: number = AutoMovieCoreQuaternion.rotateVectorY(
      posed.worldRotation,
      segment.offset,
    );
    const position: number = origin.y + offset;
    const rotation: IAutoMovieRigidTransform["rotation"] =
      AutoMovieCoreQuaternion.multiply(posed.worldRotation, segment.rotation);
    let lowest: number = first(position, rotation);
    for (let i = 1; i < lows.length; ++i)
      lowest = Math.min(lowest, lows[i]!(position, rotation));
    return lowest;
  };
}

export { prepareSegmentMinimum as prepareHumanColliderSegmentMinimum };
