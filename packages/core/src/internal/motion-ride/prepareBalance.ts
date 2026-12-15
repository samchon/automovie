import type {
  IAutoMovieMotionRide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Prepare the world balance rotation from a site's horizontal acceleration. */
export function prepareBalance(
  share: number,
  gravity: number,
): (
  root: IAutoMovieRigidTransform,
  acceleration: IAutoMovieVector3,
) => IAutoMovieMotionRide.IResult {
  function level(root: IAutoMovieRigidTransform): IAutoMovieMotionRide.IResult {
    return { root, lean: AutoMovieCoreQuaternion.identity(), angle: 0 };
  }
  if (share === 0) return level;
  return (
    root: IAutoMovieRigidTransform,
    { x, z }: IAutoMovieVector3,
  ): IAutoMovieMotionRide.IResult => {
    const axis: IAutoMovieVector3 = { x: z, y: 0, z: -x };
    const magnitude: number = AutoMovieCoreVector3.length(axis);
    if (magnitude === 0) return level(root);
    const angle: number =
      (share * Math.atan(magnitude / gravity) * 180) / Math.PI;
    return {
      root,
      lean: AutoMovieCoreQuaternion.prepareAxisAngle(axis)(angle),
      angle,
    };
  };
}
