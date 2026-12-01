import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A placement between two others: the ankle on the straight line and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at ratio 0.
 * Parameter to: The placement at ratio 1.
 * Returns: The reader of the placement from how far along; not clamped for the
 * ankle, clamped to [0, 1] for the rotation.
 */
export function prepareHumanLegPhraseBetween(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to.ankle,
    from.ankle,
  );
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: AutoMovieEngineVector3.add(
      from.ankle,
      AutoMovieEngineVector3.scale(way, ratio),
    ),
    rotation: AutoMovieEngineQuaternion.slerp(
      from.rotation,
      to.rotation,
      Math.min(1, Math.max(0, ratio)),
    ),
  });
}
