import type {
  IAutoMovieModel,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IStagedRoundShape {
  readonly model: IAutoMovieModel;
  readonly shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule;
  readonly pose: IAutoMovieRigidTransform;
}
