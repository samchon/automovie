import type {
  IAutoMovieMotionRide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Prepare the world balance rotation from a site's horizontal acceleration. */
export function prepareBalance(
  share: number,
  gravity: number,
): (
  root: IAutoMovieRigidTransform,
  acceleration: IAutoMovieVector3,
) => IAutoMovieMotionRide.IResult {
  function level(root: IAutoMovieRigidTransform): IAutoMovieMotionRide.IResult {
    return { root, lean: AutoMovieEngineQuaternion.identity(), angle: 0 };
  }
  if (share === 0) return level;
  return (
    root: IAutoMovieRigidTransform,
    { x, z }: IAutoMovieVector3,
  ): IAutoMovieMotionRide.IResult => {
    const axis: IAutoMovieVector3 = { x: z, y: 0, z: -x };
    const magnitude: number = AutoMovieEngineVector3.length(axis);
    if (magnitude === 0) return level(root);
    const angle: number =
      (share * Math.atan(magnitude / gravity) * 180) / Math.PI;
    return {
      root,
      lean: AutoMovieEngineQuaternion.prepareAxisAngle(axis)(angle),
      angle,
    };
  };
}
