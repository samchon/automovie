import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * A model bone at rest, in the model frame.
 */
export interface IPhysicalRestBone {
  bone: string;
  parent: string | null;
  neutral: IAutoMovieRigidTransform;
}
