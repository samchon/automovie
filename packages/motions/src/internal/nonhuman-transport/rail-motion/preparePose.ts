import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Bind a model origin to its track frame. */
export function preparePose<Link extends string>(
  mount?: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionPose<Link> {
  if (mount === undefined)
    return (root: IAutoMovieRigidTransform): IAutoMovieMotionPose<Link> => ({
      root,
      links: {},
      travels: {},
    });
  const offsetPosition = { ...mount.position };
  const offsetRotation = { ...mount.rotation };
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionPose<Link> => ({
    root: {
      position: AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, offsetPosition),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(
        frame.rotation,
        offsetRotation,
      ),
    },
    links: {},
    travels: {},
  });
}
