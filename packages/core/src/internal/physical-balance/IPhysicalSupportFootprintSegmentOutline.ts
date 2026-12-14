import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One contact carrier with its colliders' outlines. */
export interface IPhysicalSupportFootprintSegmentOutline {
  bone: string;
  shapes: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3[])[];
}
