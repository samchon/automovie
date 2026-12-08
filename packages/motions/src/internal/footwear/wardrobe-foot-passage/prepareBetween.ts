import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type { IFootPose } from "./IFootPose";

/**
 * Bind two stationary foot poses for a minimum-jerk transfer.
 */
export function prepareBetween(
  from: IFootPose,
  to: IFootPose,
): (ratio: number) => IFootPose {
  const point = AutoMovieEngineVector3.prepareLerp(from.point, to.point);
  const rotation = AutoMovieEngineQuaternion.prepareSlerp(
    from.rotation,
    to.rotation,
  );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): IFootPose => {
    const s: number = share(ratio);
    return { point: point(s), rotation: rotation(s) };
  };
}
