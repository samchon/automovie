import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IPhysicalSupportFitChooseScoredItem<
  Fit extends {
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>;
    residuals: Readonly<Record<string, number>>;
  },
> {
  fit: Fit;
  error: number;
  distance: number;
}
