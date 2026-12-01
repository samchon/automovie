import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * A placement between two others: the ankle on the straight line and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at share 0.
 * Parameter to: The placement at share 1.
 * Parameter share: How far along; not clamped for the ankle, clamped to [0, 1]
 * for the rotation.
 * Returns: The placement.
 */
export function humanLegPhraseBetween(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  share: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: AutoMovieEngineVector3.add(
      from.ankle,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(to.ankle, from.ankle),
        share,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.slerp(
      from.rotation,
      to.rotation,
      Math.min(1, Math.max(0, share)),
    ),
  };
}
