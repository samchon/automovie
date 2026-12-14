import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One joint of a prepared chain: its parent joint's place in the chain, -1 for
 * the chain's parent, its relative rotation's reader and its frames.
 */
export interface IPhysicalSwingReferenceComputeLink {
  parent: number;
  relative: (
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieQuaternion;
  parentFrame: IAutoMovieRigidTransform;
  childPosition: IAutoMovieVector3;
  childInverse: IAutoMovieQuaternion;
}
