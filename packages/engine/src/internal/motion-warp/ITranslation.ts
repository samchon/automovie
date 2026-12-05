import type { IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";

export interface ITranslation {
  (
    point: IAutoMovieVector3,
    target: IAutoMovieRigidTransform,
  ): IAutoMovieVector3;
}
