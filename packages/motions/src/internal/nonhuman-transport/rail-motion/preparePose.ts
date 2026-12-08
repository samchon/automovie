import { AutoMovieEngineRigidTransform } from "@automovie/engine";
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
  const offset: IAutoMovieRigidTransform = {
    position: { ...mount.position },
    rotation: { ...mount.rotation },
  };
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionPose<Link> => ({
    root: AutoMovieEngineRigidTransform.prepareCompose(frame)(offset),
    links: {},
    travels: {},
  });
}
