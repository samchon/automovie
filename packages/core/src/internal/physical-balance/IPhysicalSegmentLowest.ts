import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One contact carrier with its colliders' lowest heights. */
export interface IPhysicalSegmentLowest {
  bone: string;
  shapes: ((pose: IAutoMovieRigidTransform) => number)[];
}
