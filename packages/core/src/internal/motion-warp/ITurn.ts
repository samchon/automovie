import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface ITurn {
  (landing: IAutoMovieRigidTransform, target: IAutoMovieRigidTransform): number;
}
