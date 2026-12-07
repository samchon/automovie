import type { IAutoMovieModel, IAutoMoviePhysicalShapeSphere, IAutoMoviePhysicalShapeCapsule, IAutoMovieRigidTransform } from "@automovie/interface";

export interface IStagedRoundShape {
  readonly model: IAutoMovieModel;
  readonly shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule;
  readonly pose: IAutoMovieRigidTransform;
}
