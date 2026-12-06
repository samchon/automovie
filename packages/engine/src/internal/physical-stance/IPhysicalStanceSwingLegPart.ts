import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One part of a swinging limb and its place in the profile. */
export interface IPhysicalStanceSwingLegPart {
  index: number;
  mass: number;
  center: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
