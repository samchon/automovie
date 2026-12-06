import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IPhysicalContactSupportGoalsShape {
  bone: string;
  bounds: (pose: IAutoMovieRigidTransform) => number;
}
