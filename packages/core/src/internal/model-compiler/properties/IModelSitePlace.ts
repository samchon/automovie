import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Where a site lies in the model. */
export interface IModelSitePlace {
  readonly frame: IAutoMovieRigidTransform;

  /** Distance between its two ends, metres, or `null` for a site at one. */
  readonly span: number | null;
}
