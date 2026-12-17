import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * One joint in placing order, with its child frame's inverse rotation.
 */
export interface IProjectPhysicalTargetsPlacedJoint {
  joint: IAutoMoviePhysicalJoint;
  project: (
    rotation: IAutoMovieRigidTransform["rotation"],
  ) => IAutoMovieRigidTransform["rotation"];
  inverse: IAutoMovieRigidTransform["rotation"];
}
