import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITranslation {
  (
    point: IAutoMovieVector3,
    target: IAutoMovieRigidTransform,
  ): IAutoMovieVector3;
}
